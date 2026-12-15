import { Router } from 'express';
import { z } from 'zod';
import { config } from '../../core/config';
import { query, queryOne, withTransaction } from '../../core/db/pool';
import { createUploadTarget } from '../../core/lib/storage';
import { requireAuth, userId } from '../../core/middleware/auth';
import { HttpError, parse } from '../../core/middleware/errors';
import { services } from '../../core/modules/context';
import { emitToUsers, onClientMessage } from '../../core/realtime/hub';
import type { BackendModule } from '../../core/modules/types';
import { registerChatAdminRoutes } from './admin';
import { startChatCleanupJob } from './cleanup';
import { computeRetentionDates } from './retention';

const startConvSchema = z.object({ userId: z.string().uuid() });
const patchConvSchema = z.object({
  autoDeleteSeconds: z.number().int().min(10).max(30 * 86400).nullable().optional(),
  archived: z.boolean().optional(),
  pinned: z.boolean().optional(),
});
const sendMsgSchema = z.object({
  type: z.enum(['text', 'voice', 'image', 'post_share']).default('text'),
  body: z.string().max(4000).default(''),
  mediaUrl: z.string().url().max(1000).optional(),
  durationMs: z.number().int().min(100).max(600_000).optional(),
  clientMsgId: z.string().uuid().optional(),
});
const voiceUrlSchema = z.object({
  durationMs: z.number().int().min(100).max(600_000).optional(),
  contentType: z.string().min(3).max(80).default('audio/mp4'),
});
const blockSchema = z.object({ userId: z.string().uuid() });
const reportSchema = z.object({
  targetUserId: z.string().uuid().optional(),
  conversationId: z.string().uuid().optional(),
  reason: z.string().trim().min(2).max(400),
});
const chatSettingsSchema = z.object({
  whoCanMessage: z.enum(['everyone', 'followers', 'nobody']).optional(),
  whoCanCall: z.enum(['everyone', 'followers', 'nobody']).optional(),
  readReceipts: z.boolean().optional(),
  screenshotAlerts: z.boolean().optional(),
});

async function isBlockedBetween(a: string, b: string): Promise<boolean> {
  const row = await queryOne<{ exists: boolean }>(
    `SELECT EXISTS(
       SELECT 1 FROM user_blocks
       WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1)
     ) AS exists`,
    [a, b],
  );
  return Boolean(row?.exists);
}

async function canContact(senderId: string, recipientId: string, kind: 'message' | 'call'): Promise<boolean> {
  if (senderId === recipientId) return false;
  if (await isBlockedBetween(senderId, recipientId)) return false;

  const settings = await queryOne<{ who_can_message: string; who_can_call: string }>(
    'SELECT who_can_message, who_can_call FROM user_chat_settings WHERE user_id = $1',
    [recipientId],
  );
  const policy =
    kind === 'call'
      ? settings?.who_can_call ?? 'everyone'
      : settings?.who_can_message ?? 'everyone';

  if (policy === 'nobody') return false;
  if (policy === 'followers') {
    const f = await queryOne<{ exists: boolean }>(
      `SELECT EXISTS(
         SELECT 1 FROM follows
         WHERE (follower_id = $1 AND followee_id = $2) OR (follower_id = $2 AND followee_id = $1)
       ) AS exists`,
      [senderId, recipientId],
    );
    return Boolean(f?.exists);
  }
  return true;
}

export const chatModule: BackendModule = {
  id: 'chat',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  migrationsDir: `${__dirname}/migrations`,
  startJobs() {
    return startChatCleanupJob(config.chat.cleanupIntervalSeconds);
  },
  register(app) {
    services.provide('chat.canContact', canContact);
    services.provide('chat.isBlockedBetween', isBlockedBetween);

    onClientMessage('typing', async (uid, msg) => {
      const conversationId = String(msg?.conversationId ?? '');
      if (!conversationId) return;
      const peers = await query<{ user_id: string }>(
        'SELECT user_id FROM conversation_members WHERE conversation_id = $1 AND user_id <> $2',
        [conversationId, uid],
      );
      emitToUsers(
        peers.map((p) => p.user_id),
        { type: 'typing', conversationId, userId: uid, active: Boolean(msg?.active ?? true) },
      );
    });

    const r = Router();
    registerChatAdminRoutes(r);

    r.get('/chat/conversations', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const filter = String(req.query.filter ?? 'active');
        const statusFilter = filter === 'requests' ? 'request' : 'active';

        const rows = await query<any>(
          `SELECT c.id, c.auto_delete_seconds AS "autoDeleteSeconds", c.updated_at AS "updatedAt",
                  me.status AS "memberStatus", me.archived, me.pinned, me.last_read_at AS "lastReadAt",
                  other.user_id AS "peerId", pr.handle AS "peerHandle", pr.display_name AS "peerName",
                  pr.avatar_url AS "peerAvatar",
                  lm.body AS "lastMessage", lm.type AS "lastType", lm.created_at AS "lastMessageAt",
                  (SELECT count(*)::int FROM messages m
                   WHERE m.conversation_id = c.id
                     AND m.sender_id <> $1
                     AND m.hidden_at IS NULL
                     AND m.created_at > me.last_read_at) AS "unreadCount"
           FROM conversation_members me
           JOIN conversations c ON c.id = me.conversation_id
           LEFT JOIN conversation_members other ON other.conversation_id = c.id AND other.user_id <> $1
           LEFT JOIN profiles pr ON pr.user_id = other.user_id
           LEFT JOIN LATERAL (
             SELECT body, type, created_at FROM messages m
             WHERE m.conversation_id = c.id AND m.hidden_at IS NULL
             ORDER BY created_at DESC LIMIT 1
           ) lm ON true
           WHERE me.user_id = $1 AND me.status = $2
           ORDER BY me.pinned DESC, COALESCE(lm.created_at, c.updated_at) DESC`,
          [uid, statusFilter],
        );
        res.json({ items: rows });
      } catch (e) {
        next(e);
      }
    });

    r.post('/chat/conversations', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const { userId: peerId } = parse(startConvSchema, req.body);
        if (peerId === uid) throw new HttpError(400, 'cannot_message_self');
        if (await isBlockedBetween(uid, peerId)) {
          throw new HttpError(403, 'user_blocked');
        }
        const allowed = await canContact(uid, peerId, 'message');
        if (!allowed) throw new HttpError(403, 'messaging_restricted');

        const existing = await queryOne<{ id: string; status: string }>(
          `SELECT c.id, me.status
           FROM conversation_members me
           JOIN conversations c ON c.id = me.conversation_id
           JOIN conversation_members peer ON peer.conversation_id = c.id
           WHERE me.user_id = $1 AND peer.user_id = $2
           LIMIT 1`,
          [uid, peerId],
        );
        if (existing) {
          res.json({ id: existing.id, status: existing.status, memberStatus: existing.status });
          return;
        }

        const peerFollowsSender = await queryOne<{ exists: boolean }>(
          'SELECT EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND followee_id = $2) AS exists',
          [peerId, uid],
        );
        const peerStatus = peerFollowsSender?.exists ? 'active' : 'request';

        const created = await withTransaction(async (client) => {
          const conv = await client.query<{ id: string }>(
            'INSERT INTO conversations (created_by) VALUES ($1) RETURNING id',
            [uid],
          );
          const cid = conv.rows[0].id;
          await client.query(
            'INSERT INTO conversation_members (conversation_id, user_id, status) VALUES ($1, $2, $3), ($1, $4, $5)',
            [cid, uid, 'active', peerId, peerStatus],
          );
          return cid;
        });

        res.status(201).json({ id: created, status: 'active', memberStatus: 'active', peerStatus });
      } catch (e) {
        next(e);
      }
    });

    r.patch('/chat/conversations/:id', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const cid = req.params.id;
        const body = parse(patchConvSchema, req.body);
        const member = await queryOne(
          'SELECT user_id FROM conversation_members WHERE conversation_id = $1 AND user_id = $2',
          [cid, uid],
        );
        if (!member) throw new HttpError(404, 'conversation_not_found');

        if (body.autoDeleteSeconds !== undefined) {
          await query(
            'UPDATE conversations SET auto_delete_seconds = $2, updated_at = now() WHERE id = $1',
            [cid, body.autoDeleteSeconds],
          );
        }
        if (body.archived !== undefined || body.pinned !== undefined) {
          await query(
            `UPDATE conversation_members
             SET archived = COALESCE($3, archived), pinned = COALESCE($4, pinned)
             WHERE conversation_id = $1 AND user_id = $2`,
            [cid, uid, body.archived ?? null, body.pinned ?? null],
          );
        }
        const conv = await queryOne(
          'SELECT id, auto_delete_seconds AS "autoDeleteSeconds" FROM conversations WHERE id = $1',
          [cid],
        );
        res.json(conv);
      } catch (e) {
        next(e);
      }
    });

    r.delete('/chat/conversations/:id', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        await query(
          "UPDATE conversation_members SET status = 'declined' WHERE conversation_id = $1 AND user_id = $2",
          [req.params.id, uid],
        );
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    r.post('/chat/conversations/:id/accept', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        await query(
          "UPDATE conversation_members SET status = 'active' WHERE conversation_id = $1 AND user_id = $2",
          [req.params.id, uid],
        );
        res.json({ ok: true, status: 'active' });
      } catch (e) {
        next(e);
      }
    });

    r.post('/chat/conversations/:id/decline', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        await query(
          "UPDATE conversation_members SET status = 'declined' WHERE conversation_id = $1 AND user_id = $2",
          [req.params.id, uid],
        );
        res.json({ ok: true, status: 'declined' });
      } catch (e) {
        next(e);
      }
    });

    r.get('/chat/conversations/:id/messages', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const cid = req.params.id;
        const member = await queryOne(
          'SELECT user_id FROM conversation_members WHERE conversation_id = $1 AND user_id = $2',
          [cid, uid],
        );
        if (!member) throw new HttpError(404, 'conversation_not_found');

        const items = await query<any>(
          `SELECT m.id, m.conversation_id AS "conversationId", m.sender_id AS "senderId",
                  pr.handle AS "senderHandle", pr.display_name AS "senderName",
                  m.type, m.body, m.media_url AS "mediaUrl", m.duration_ms AS "durationMs",
                  m.client_msg_id AS "clientMsgId", m.expires_at AS "expiresAt",
                  m.created_at AS "createdAt"
           FROM messages m
           JOIN profiles pr ON pr.user_id = m.sender_id
           WHERE m.conversation_id = $1
             AND m.hidden_at IS NULL
             AND m.deleted_by_sender = false
           ORDER BY m.created_at ASC
           LIMIT 100`,
          [cid],
        );
        res.json({ items });
      } catch (e) {
        next(e);
      }
    });

    r.post('/chat/conversations/:id/messages', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const cid = req.params.id;
        const body = parse(sendMsgSchema, req.body);

        const members = await query<{ user_id: string; status: string }>(
          'SELECT user_id, status FROM conversation_members WHERE conversation_id = $1',
          [cid],
        );
        if (!members.some((m) => m.user_id === uid)) {
          throw new HttpError(404, 'conversation_not_found');
        }
        const peers = members.filter((m) => m.user_id !== uid);
        for (const peer of peers) {
          if (await isBlockedBetween(uid, peer.user_id)) {
            throw new HttpError(403, 'user_blocked');
          }
        }

        if (body.clientMsgId) {
          const existing = await queryOne<any>(
            `SELECT id, conversation_id AS "conversationId", sender_id AS "senderId", type, body,
                    media_url AS "mediaUrl", duration_ms AS "durationMs",
                    client_msg_id AS "clientMsgId", expires_at AS "expiresAt", created_at AS "createdAt"
             FROM messages WHERE conversation_id = $1 AND client_msg_id = $2`,
            [cid, body.clientMsgId],
          );
          if (existing) {
            res.status(201).json(existing);
            return;
          }
        }

        const conv = await queryOne<{ auto_delete_seconds: number | null }>(
          'SELECT auto_delete_seconds FROM conversations WHERE id = $1',
          [cid],
        );
        const retention = computeRetentionDates(conv?.auto_delete_seconds, config.chat.retentionDays);

        const created = await queryOne<any>(
          `INSERT INTO messages (conversation_id, sender_id, type, body, media_url, duration_ms, client_msg_id, expires_at, purge_after)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING id, conversation_id AS "conversationId", sender_id AS "senderId", type, body,
                     media_url AS "mediaUrl", duration_ms AS "durationMs",
                     client_msg_id AS "clientMsgId", expires_at AS "expiresAt", created_at AS "createdAt"`,
          [
            cid,
            uid,
            body.type,
            body.body,
            body.mediaUrl ?? null,
            body.durationMs ?? null,
            body.clientMsgId ?? null,
            retention.expiresAt,
            retention.purgeAfter,
          ],
        );

        await query('UPDATE conversations SET updated_at = now() WHERE id = $1', [cid]);

        emitToUsers(
          peers.map((p) => p.user_id),
          { type: 'message:new', conversationId: cid, message: created },
        );

        const notify = services.get<
          (u: string, k: string, t: string, b: string, d?: Record<string, unknown>) => Promise<void>
        >('notifications.notify');
        if (notify) {
          for (const peer of peers) {
            await notify(
              peer.user_id,
              'message',
              'New message',
              body.type === 'voice' ? 'Sent a voice message' : (body.body ?? '').slice(0, 80),
              { conversationId: cid, messageId: created.id },
            ).catch(() => undefined);
          }
        }

        res.status(201).json(created);
      } catch (e) {
        next(e);
      }
    });

    r.delete('/chat/messages/:id', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const msg = await queryOne<{ id: string; conversation_id: string }>(
          'SELECT id, conversation_id FROM messages WHERE id = $1 AND sender_id = $2',
          [req.params.id, uid],
        );
        if (!msg) throw new HttpError(404, 'message_not_found');
        await query('UPDATE messages SET deleted_by_sender = true WHERE id = $1', [msg.id]);
        const peers = await query<{ user_id: string }>(
          'SELECT user_id FROM conversation_members WHERE conversation_id = $1',
          [msg.conversation_id],
        );
        emitToUsers(
          peers.map((p) => p.user_id),
          { type: 'message:deleted', conversationId: msg.conversation_id, messageId: msg.id },
        );
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    r.post('/chat/conversations/:id/read', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const cid = req.params.id;
        await query(
          'UPDATE conversation_members SET last_read_at = now() WHERE conversation_id = $1 AND user_id = $2',
          [cid, uid],
        );
        const peers = await query<{ user_id: string }>(
          'SELECT user_id FROM conversation_members WHERE conversation_id = $1 AND user_id <> $2',
          [cid, uid],
        );
        emitToUsers(
          peers.map((p) => p.user_id),
          { type: 'message:read', conversationId: cid, userId: uid, readAt: new Date().toISOString() },
        );
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    r.post('/chat/voice/upload-url', requireAuth, async (req, res, next) => {
      try {
        const body = parse(voiceUrlSchema, req.body ?? {});
        const target = await createUploadTarget('voice', 'm4a', body.contentType ?? 'audio/mp4');
        res.json({ ...target, mode: target.dev ? 'local' : 's3', durationMs: body.durationMs ?? null, method: 'PUT' });
      } catch (e) {
        next(e);
      }
    });

    r.get('/chat/unread-count', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const row = await queryOne<{ n: number }>(
          `SELECT count(*)::int AS n
           FROM messages m
           JOIN conversation_members me ON me.conversation_id = m.conversation_id AND me.user_id = $1
           WHERE m.sender_id <> $1 AND m.hidden_at IS NULL AND m.deleted_by_sender = false
             AND m.created_at > me.last_read_at`,
          [uid],
        );
        const count = row?.n ?? 0;
        res.json({ count, unread: count });
      } catch (e) {
        next(e);
      }
    });

    r.get('/chat/blocks', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const items = await query<any>(
          `SELECT b.blocked_id AS id, p.handle, p.display_name AS "displayName", p.avatar_url AS "avatarUrl", b.created_at AS "createdAt"
           FROM user_blocks b JOIN profiles p ON p.user_id = b.blocked_id
           WHERE b.blocker_id = $1 ORDER BY b.created_at DESC`,
          [uid],
        );
        res.json({ items });
      } catch (e) {
        next(e);
      }
    });

    r.post('/chat/blocks', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const { userId: target } = parse(blockSchema, req.body);
        if (target === uid) throw new HttpError(400, 'cannot_block_self');
        await query(
          'INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [uid, target],
        );
        res.status(201).json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    r.delete('/chat/blocks/:userId', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        await query('DELETE FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2', [
          uid,
          req.params.userId,
        ]);
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    r.post('/chat/reports', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const body = parse(reportSchema, req.body);
        await query(
          'INSERT INTO user_reports (reporter_id, target_user_id, conversation_id, reason) VALUES ($1, $2, $3, $4)',
          [uid, body.targetUserId ?? null, body.conversationId ?? null, body.reason],
        );
        res.status(201).json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    r.get('/me/chat-settings', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const row = await queryOne<any>(
          `SELECT who_can_message AS "whoCanMessage", who_can_call AS "whoCanCall",
                  read_receipts AS "readReceipts", screenshot_alerts AS "screenshotAlerts"
           FROM user_chat_settings WHERE user_id = $1`,
          [uid],
        );
        res.json(
          row ?? {
            whoCanMessage: 'everyone',
            whoCanCall: 'everyone',
            readReceipts: true,
            screenshotAlerts: true,
          },
        );
      } catch (e) {
        next(e);
      }
    });

    r.put('/me/chat-settings', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const body = parse(chatSettingsSchema, req.body);
        const row = await queryOne<any>(
          `INSERT INTO user_chat_settings (user_id, who_can_message, who_can_call, read_receipts, screenshot_alerts, updated_at)
           VALUES ($1, COALESCE($2, 'everyone'), COALESCE($3, 'everyone'), COALESCE($4, true), COALESCE($5, true), now())
           ON CONFLICT (user_id) DO UPDATE SET
             who_can_message = COALESCE($2, user_chat_settings.who_can_message),
             who_can_call = COALESCE($3, user_chat_settings.who_can_call),
             read_receipts = COALESCE($4, user_chat_settings.read_receipts),
             screenshot_alerts = COALESCE($5, user_chat_settings.screenshot_alerts),
             updated_at = now()
           RETURNING who_can_message AS "whoCanMessage", who_can_call AS "whoCanCall",
                     read_receipts AS "readReceipts", screenshot_alerts AS "screenshotAlerts"`,
          [
            uid,
            body.whoCanMessage ?? null,
            body.whoCanCall ?? null,
            body.readReceipts ?? null,
            body.screenshotAlerts ?? null,
          ],
        );
        res.json(row);
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
