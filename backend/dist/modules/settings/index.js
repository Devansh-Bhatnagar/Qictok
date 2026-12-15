"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settingsModule = void 0;
const express_1 = require("express");
const pool_1 = require("../../core/db/pool");
const auth_1 = require("../../core/middleware/auth");
exports.settingsModule = {
    id: 'settings',
    version: '1.0.0',
    dependsOn: ['core-auth', 'permissions'],
    register(app, ctx) {
        const r = (0, express_1.Router)();
        r.get('/settings', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const [profile, interests, consents, blocks] = await Promise.all([
                    (0, pool_1.queryOne)(`SELECT u.id, u.phone, p.handle, p.display_name AS "displayName", p.avatar_url AS "avatarUrl", p.bio
             FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = $1`, [uid]),
                    (0, pool_1.query)('SELECT tag FROM interests WHERE user_id = $1 ORDER BY weight DESC', [uid]),
                    (0, pool_1.query)('SELECT kind, granted FROM consents WHERE user_id = $1', [uid]),
                    ctx.isEnabled('chat')
                        ? (0, pool_1.query)('SELECT blocked_id FROM user_blocks WHERE blocker_id = $1', [uid]).catch(() => [])
                        : Promise.resolve([]),
                ]);
                res.json({
                    account: profile,
                    interests: interests.map((i) => i.tag),
                    consents: Object.fromEntries(consents.map((c) => [c.kind, c.granted])),
                    blockedCount: blocks.length,
                    modulesEnabled: ctx.enabled,
                    appInfo: {
                        name: 'QICTOK',
                        version: '1.0.0',
                    },
                });
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map