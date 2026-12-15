"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onboardingModule = exports.AVAILABLE_INTERESTS = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const pool_1 = require("../../core/db/pool");
const auth_1 = require("../../core/middleware/auth");
const errors_1 = require("../../core/middleware/errors");
const putInterestsSchema = zod_1.z.object({
    tags: zod_1.z
        .array(zod_1.z.string().trim().min(1).max(32).regex(/^[a-z0-9_ -]+$/i))
        .min(1)
        .max(20),
});
exports.AVAILABLE_INTERESTS = [
    'street_food',
    'travel',
    'mountains',
    'sunrise',
    'sunset',
    'music',
    'dance',
    'art',
    'fashion',
    'city',
    'nature',
    'lofi',
    'beach',
    'calm',
    'friends',
];
exports.onboardingModule = {
    id: 'onboarding',
    version: '1.0.0',
    dependsOn: ['core-auth'],
    register(app) {
        const r = (0, express_1.Router)();
        r.get('/me/interests', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const rows = await (0, pool_1.query)('SELECT tag, weight FROM interests WHERE user_id = $1 ORDER BY weight DESC, tag ASC', [uid]);
                res.json({
                    interests: rows.map((x) => x.tag),
                    weights: rows,
                    available: exports.AVAILABLE_INTERESTS,
                });
            }
            catch (e) {
                next(e);
            }
        });
        r.put('/me/interests', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const { tags } = (0, errors_1.parse)(putInterestsSchema, req.body);
                const normalized = Array.from(new Set(tags.map((t) => t.toLowerCase().replace(/\s+/g, '_'))));
                await (0, pool_1.withTransaction)(async (client) => {
                    await client.query('DELETE FROM interests WHERE user_id = $1', [uid]);
                    for (let i = 0; i < normalized.length; i++) {
                        const weight = Math.max(1.0, 2.0 - i * 0.15);
                        await client.query('INSERT INTO interests (user_id, tag, weight) VALUES ($1, $2, $3) ON CONFLICT (user_id, tag) DO UPDATE SET weight = EXCLUDED.weight, updated_at = now()', [uid, normalized[i], weight]);
                    }
                    await client.query('UPDATE profiles SET onboarded = true, updated_at = now() WHERE user_id = $1', [uid]);
                });
                res.json({ ok: true, interests: normalized, onboarded: true });
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map