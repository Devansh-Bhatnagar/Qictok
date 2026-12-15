import { Router } from 'express';
import { z } from 'zod';
import { config } from '../../core/config';
import { query, queryOne } from '../../core/db/pool';
import { requireAuth, userId } from '../../core/middleware/auth';
import { HttpError, parse } from '../../core/middleware/errors';
import { services } from '../../core/modules/context';
import { emitToUser, onClientMessage } from '../../core/realtime/hub';
import type { BackendModule } from '../../core/modules/types';
import { buildIceServers } from './ice';

const startCallSchema = z.object({
  calleeId: z.string().uuid(),
  type: z.enum(['voice', 'video']).default('voice'),
  conversationId: z.string().uuid().optional(),
});

async function getCallParticipantPeer(callId: string, uid: string): Promise<{
  call: { id: string; caller_id: string; callee_id: string; type: string; status: string };
  peerId: string;
} | null> {
  const call = await queryOne<any>(
    'SELECT id, caller_id, callee_id, type, status FROM calls WHERE id = $1',
    [callId],
  );
  if (!call) return null;
  if (call.caller_id !== uid && call.callee_id !== uid) return null;
  const peerId = call.caller_id === uid ? call.callee_id : call.caller_id;
  return { call, peerId };
}

export const callingModule: BackendModule = {
  id: 'calling',
  version: '1.0.0',
  dependsOn: ['core-auth', 'chat'],
  migrationsDir: `${__dirname}/migrations`,
  startJobs() {
    const timer = setInterval(async () => {
      try {
        const missed = await query<{ id: string; caller_id: string; callee_id: string }>(
          `UPDATE calls
           SET status = 'missed', ended_reason = 'ring_timeout', ended_at = now()
           WHERE status = 'ringing' AND created_at < now() - ($1 || ' seconds')::interval
           RETURNING id, caller_id, callee_id`,
          [config.calls.ringTimeoutSeconds],
        );
        for (const c of missed) {
          emitToUser(c.caller_id, { type: 'call:state', callId: c.id, status: 'missed' });
          emitToUser(c.callee_id, { type: 'call:state', callId: c.id, status: 'missed' });
        }
      } catch {
        // ignore transient polling error
      }
    }, 10_000);
    return () => clearInterval(timer);
  },
  register(app) {
    const relayTypes = [
      'call:offer',
      'call:answer',
      'call:ice',
      'call:upgrade',
      'call:upgrade_answer',
      'call:capture_detected',
    ] as const;

    for (const evt of relayTypes) {
      onClientMessage(evt, async (uid, msg) => {
        const callId = String(msg?.callId ?? '');
        if (!callId) return;
        const found = await getCallParticipantPeer(callId, uid);
        if (!found) return;
        if (evt === 'call:answer') {
          await query(
            "UPDATE calls SET status = 'active', answered_at = COALESCE(answered_at, now()) WHERE id = $1",
            [callId],
          );
        }
        emitToUser(found.peerId, {
          ...msg,
          type: evt,
          callId,
          from: uid,
        });
      });
    }

    const r = Router();

    r.get('/calls/ice-servers', requireAuth, (req, res) => {
      const uid = userId(req);
      res.json({ iceServers: buildIceServers(uid) });
    });

    r.post('/calls', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const body = parse(startCallSchema, req.body);
        if (body.calleeId === uid) throw new HttpError(400, 'cannot_call_self');

        const canContact = services.get<
          (s: string, r: string, k: 'message' | 'call') => Promise<boolean>
        >('chat.canContact');
        if (canContact) {
          const ok = await canContact(uid, body.calleeId, 'call');
          if (!ok) throw new HttpError(403, 'call_restricted');
        }

        const hourly = await queryOne<{ n: number }>(
          "SELECT count(*)::int AS n FROM calls WHERE caller_id = $1 AND created_at > now() - interval '1 hour'",
          [uid],
        );
        if ((hourly?.n ?? 0) >= config.calls.perHour) {
          throw new HttpError(429, 'call_rate_limit', 'Too many calls this hour.');
        }
        const pairCount = await queryOne<{ n: number }>(
          "SELECT count(*)::int AS n FROM calls WHERE caller_id = $1 AND callee_id = $2 AND created_at > now() - interval '10 minutes'",
          [uid, body.calleeId],
        );
        if ((pairCount?.n ?? 0) >= config.calls.perPersonPer10Min) {
          throw new HttpError(429, 'call_pair_rate_limit', 'Too many call attempts to this person.');
        }

        const call = await queryOne<any>(
          `INSERT INTO calls (caller_id, callee_id, conversation_id, type, status)
           VALUES ($1, $2, $3, $4, 'ringing')
           RETURNING id, caller_id AS "callerId", callee_id AS "calleeId",
                     conversation_id AS "conversationId", type, status, created_at AS "createdAt"`,
          [uid, body.calleeId, body.conversationId ?? null, body.type],
        );

        const callerProfile = await queryOne<{ handle: string; display_name: string; avatar_url: string | null }>(
          'SELECT handle, display_name, avatar_url FROM profiles WHERE user_id = $1',
          [uid],
        );

        emitToUser(body.calleeId, {
          type: 'call:incoming',
          call,
          caller: {
            id: uid,
            handle: callerProfile?.handle ?? 'unknown',
            displayName: callerProfile?.display_name ?? 'QICTOK User',
            avatarUrl: callerProfile?.avatar_url ?? null,
          },
        });

        const notify = services.get<
          (u: string, k: string, t: string, b: string, d?: Record<string, unknown>) => Promise<void>
        >('notifications.notify');
        if (notify) {
          await notify(
            body.calleeId,
            'call',
            `Incoming ${body.type} call`,
            `${callerProfile?.display_name ?? 'Someone'} is calling you`,
            { callId: call.id, callType: body.type },
          ).catch(() => undefined);
        }

        res.status(201).json({ call, iceServers: buildIceServers(uid) });
      } catch (e) {
        next(e);
      }
    });

    r.get('/calls', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const items = await query<any>(
          `SELECT c.id, c.caller_id AS "callerId", c.callee_id AS "calleeId",
                  c.conversation_id AS "conversationId", c.type, c.status,
                  c.ended_reason AS "endedReason", c.answered_at AS "answeredAt",
                  c.ended_at AS "endedAt", c.created_at AS "createdAt",
                  CASE WHEN c.caller_id = $1 THEN 'outgoing' ELSE 'incoming' END AS direction,
                  pr.handle AS "peerHandle", pr.display_name AS "peerName", pr.avatar_url AS "peerAvatar"
           FROM calls c
           JOIN profiles pr ON pr.user_id = CASE WHEN c.caller_id = $1 THEN c.callee_id ELSE c.caller_id END
           WHERE (c.caller_id = $1 AND c.deleted_by_caller = false)
              OR (c.callee_id = $1 AND c.deleted_by_callee = false)
           ORDER BY c.created_at DESC
           LIMIT 50`,
          [uid],
        );
        res.json({ items });
      } catch (e) {
        next(e);
      }
    });

    r.get('/calls/:id', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const call = await queryOne<any>(
          `SELECT id, caller_id AS "callerId", callee_id AS "calleeId", type, status,
                  answered_at AS "answeredAt", ended_at AS "endedAt", created_at AS "createdAt"
           FROM calls WHERE id = $1 AND (caller_id = $2 OR callee_id = $2)`,
          [req.params.id, uid],
        );
        if (!call) throw new HttpError(404, 'call_not_found');
        res.json({ call });
      } catch (e) {
        next(e);
      }
    });

    r.post('/calls/:id/reject', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const found = await getCallParticipantPeer(req.params.id, uid);
        if (!found) throw new HttpError(404, 'call_not_found');
        await query(
          "UPDATE calls SET status = 'rejected', ended_reason = 'rejected', ended_at = now() WHERE id = $1",
          [found.call.id],
        );
        emitToUser(found.peerId, { type: 'call:state', callId: found.call.id, status: 'rejected' });
        res.json({ ok: true, status: 'rejected' });
      } catch (e) {
        next(e);
      }
    });

    r.post('/calls/:id/end', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const found = await getCallParticipantPeer(req.params.id, uid);
        if (!found) throw new HttpError(404, 'call_not_found');
        await query(
          "UPDATE calls SET status = 'ended', ended_reason = 'hangup', ended_at = now() WHERE id = $1",
          [found.call.id],
        );
        emitToUser(found.peerId, { type: 'call:state', callId: found.call.id, status: 'ended' });
        res.json({ ok: true, status: 'ended' });
      } catch (e) {
        next(e);
      }
    });

    r.delete('/calls/:id', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        await query(
          `UPDATE calls
           SET deleted_by_caller = CASE WHEN caller_id = $2 THEN true ELSE deleted_by_caller END,
               deleted_by_callee = CASE WHEN callee_id = $2 THEN true ELSE deleted_by_callee END
           WHERE id = $1 AND (caller_id = $2 OR callee_id = $2)`,
          [req.params.id, uid],
        );
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    r.delete('/calls', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        await query(
          `UPDATE calls
           SET deleted_by_caller = CASE WHEN caller_id = $1 THEN true ELSE deleted_by_caller END,
               deleted_by_callee = CASE WHEN callee_id = $1 THEN true ELSE deleted_by_callee END
           WHERE caller_id = $1 OR callee_id = $1`,
          [uid],
        );
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
