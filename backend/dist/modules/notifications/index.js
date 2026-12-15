"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationsModule = void 0;
exports.notifyUser = notifyUser;
const express_1 = require("express");
const zod_1 = require("zod");
const pool_1 = require("../../core/db/pool");
const auth_1 = require("../../core/middleware/auth");
const errors_1 = require("../../core/middleware/errors");
const context_1 = require("../../core/modules/context");
const hub_1 = require("../../core/realtime/hub");
const push_1 = require("./push");
const readSchema = zod_1.z.object({
    ids: zod_1.z.array(zod_1.z.string().uuid()).max(100).optional(),
});
const deviceSchema = zod_1.z.object({
    token: zod_1.z.string().min(4).max(512),
    platform: zod_1.z.enum(['fcm', 'apns', 'voip', 'android', 'ios']).default('fcm'),
});
async function notifyUser(targetUserId, kind, title, body, data = {}) {
    const rows = await (0, pool_1.query)(`INSERT INTO notifications (user_id, kind, title, body, data)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, created_at`, [targetUserId, kind, title, body, JSON.stringify(data)]);
    const n = rows[0];
    (0, hub_1.emitToUser)(targetUserId, {
        type: 'notification:new',
        notification: { id: n.id, kind, title, body, data, readAt: null, createdAt: n.created_at },
    });
    const hasConsent = context_1.services.get('permissions.hasConsent');
    const allowed = hasConsent ? await hasConsent(targetUserId, 'notifications') : true;
    if (allowed) {
        await (0, push_1.pushToUser)(targetUserId, { title, body, data: { ...data, kind } });
    }
}
exports.notificationsModule = {
    id: 'notifications',
    version: '1.0.0',
    dependsOn: ['core-auth'],
    migrationsDir: `${__dirname}/migrations`,
    register(app) {
        context_1.services.provide('notifications.notify', notifyUser);
        context_1.services.provide('notifications.pushToUser', push_1.pushToUser);
        const r = (0, express_1.Router)();
        r.get('/notifications', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const items = await (0, pool_1.query)(`SELECT id, kind, title, body, data, read_at AS "readAt", created_at AS "createdAt"
           FROM notifications
           WHERE user_id = $1
           ORDER BY created_at DESC
           LIMIT 60`, [uid]);
                const unreadCount = items.filter((i) => !i.readAt).length;
                res.json({ items, unreadCount });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/notifications/read', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const { ids } = (0, errors_1.parse)(readSchema, req.body ?? {});
                if (ids && ids.length > 0) {
                    await (0, pool_1.query)('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND id = ANY($2::uuid[]) AND read_at IS NULL', [uid, ids]);
                }
                else {
                    await (0, pool_1.query)('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL', [uid]);
                }
                res.json({ ok: true });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/notifications/devices', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const body = (0, errors_1.parse)(deviceSchema, req.body);
                await (0, pool_1.query)(`INSERT INTO device_tokens (user_id, token, platform, updated_at)
           VALUES ($1, $2, $3, now())
           ON CONFLICT (token) DO UPDATE SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, updated_at = now()`, [uid, body.token, body.platform]);
                res.status(201).json({ ok: true });
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map