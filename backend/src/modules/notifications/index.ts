import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../core/db/pool';
import { requireAuth, userId } from '../../core/middleware/auth';
import { parse } from '../../core/middleware/errors';
import { services } from '../../core/modules/context';
import { emitToUser } from '../../core/realtime/hub';
import type { BackendModule } from '../../core/modules/types';
import { pushToUser } from './push';

const readSchema = z.object({
  ids: z.array(z.string().uuid()).max(100).optional(),
});

const deviceSchema = z.object({
  token: z.string().min(4).max(512),
  platform: z.enum(['fcm', 'apns', 'voip', 'android', 'ios']).default('fcm'),
});

export async function notifyUser(
  targetUserId: string,
  kind: string,
  title: string,
  body: string,
  data: Record<string, unknown> = {},
): Promise<void> {
  const rows = await query<{ id: string; created_at: string }>(
    `INSERT INTO notifications (user_id, kind, title, body, data)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, created_at`,
    [targetUserId, kind, title, body, JSON.stringify(data)],
  );
  const n = rows[0];
  emitToUser(targetUserId, {
    type: 'notification:new',
    notification: { id: n.id, kind, title, body, data, readAt: null, createdAt: n.created_at },
  });

  const hasConsent = services.get<(u: string, k: string) => Promise<boolean>>(
    'permissions.hasConsent',
  );
  const allowed = hasConsent ? await hasConsent(targetUserId, 'notifications') : true;
  if (allowed) {
    await pushToUser(targetUserId, { title, body, data: { ...data, kind } });
  }
}

export const notificationsModule: BackendModule = {
  id: 'notifications',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  migrationsDir: `${__dirname}/migrations`,
  register(app) {
    services.provide('notifications.notify', notifyUser);
    services.provide('notifications.pushToUser', pushToUser);

    const r = Router();

    r.get('/notifications', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const items = await query<any>(
          `SELECT id, kind, title, body, data, read_at AS "readAt", created_at AS "createdAt"
           FROM notifications
           WHERE user_id = $1
           ORDER BY created_at DESC
           LIMIT 60`,
          [uid],
        );
        const unreadCount = items.filter((i) => !i.readAt).length;
        res.json({ items, unreadCount });
      } catch (e) {
        next(e);
      }
    });

    r.post('/notifications/read', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const { ids } = parse(readSchema, req.body ?? {});
        if (ids && ids.length > 0) {
          await query(
            'UPDATE notifications SET read_at = now() WHERE user_id = $1 AND id = ANY($2::uuid[]) AND read_at IS NULL',
            [uid, ids],
          );
        } else {
          await query(
            'UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL',
            [uid],
          );
        }
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    r.post('/notifications/devices', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const body = parse(deviceSchema, req.body);
        await query(
          `INSERT INTO device_tokens (user_id, token, platform, updated_at)
           VALUES ($1, $2, $3, now())
           ON CONFLICT (token) DO UPDATE SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, updated_at = now()`,
          [uid, body.token, body.platform],
        );
        res.status(201).json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
