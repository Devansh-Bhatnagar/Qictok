"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.feedModule = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const pool_1 = require("../../core/db/pool");
const auth_1 = require("../../core/middleware/auth");
const errors_1 = require("../../core/middleware/errors");
const context_1 = require("../../core/modules/context");
const curator_1 = require("../curator/curator");
const REACTION_TYPES = ['replay', 'wow', 'haha', 'fire', 'save', 'clap', 'love', 'dislike'];
const INPUT_METHODS = ['tap', 'long_press', 'air_swipe', 'pinch', 'neural_intent', 'emotion'];
const feedQuerySchema = zod_1.z.object({
    mood: zod_1.z.enum(['relaxed', 'focused', 'joyful', 'curious', 'tired']).optional(),
    localHour: zod_1.z.coerce.number().int().min(0).max(23).optional(),
    dayOfWeek: zod_1.z.coerce.number().int().min(0).max(6).optional(),
    locationType: zod_1.z.enum(['home', 'commute', 'work', 'outdoors', 'unknown']).optional(),
    limit: zod_1.z.coerce.number().int().min(1).max(30).optional(),
    cursor: zod_1.z.string().optional(),
});
const feedEventSchema = zod_1.z.object({
    postId: zod_1.z.string().uuid().optional(),
    event: zod_1.z.enum(['impression', 'watch', 'skip', 'rewatch', 'open_profile', 'search', 'rerank']),
    watchMs: zod_1.z.number().int().min(0).max(3600_000).optional(),
    mood: zod_1.z.string().max(32).optional(),
    context: zod_1.z.record(zod_1.z.unknown()).optional(),
});
const reactionSchema = zod_1.z.object({
    postId: zod_1.z.string().uuid(),
    type: zod_1.z.enum(REACTION_TYPES),
    source: zod_1.z.enum(['explicit', 'detected']).default('explicit'),
    inputMethod: zod_1.z.enum(INPUT_METHODS).default('tap'),
    confidence: zod_1.z.number().min(0).max(1).optional(),
});
exports.feedModule = {
    id: 'feed',
    version: '1.0.0',
    dependsOn: ['curator', 'core-auth'],
    register(app) {
        const r = (0, express_1.Router)();
        r.get('/feed', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const q = (0, errors_1.parse)(feedQuerySchema, req.query);
                const result = await (0, curator_1.curateFeed)({
                    userId: uid,
                    mood: q.mood,
                    localHour: q.localHour,
                    dayOfWeek: q.dayOfWeek,
                    locationType: q.locationType,
                    limit: q.limit,
                    cursor: q.cursor,
                });
                res.json(result);
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/feed/events', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const body = (0, errors_1.parse)(feedEventSchema, req.body);
                await (0, pool_1.query)(`INSERT INTO feed_events (user_id, post_id, event, watch_ms, mood, context)
           VALUES ($1, $2, $3, $4, $5, $6)`, [
                    uid,
                    body.postId ?? null,
                    body.event,
                    body.watchMs ?? null,
                    body.mood ?? null,
                    JSON.stringify(body.context ?? {}),
                ]);
                if (body.postId) {
                    if (body.event === 'rewatch')
                        await (0, curator_1.learnFromReaction)(uid, body.postId, 0.15);
                    if (body.event === 'skip' && (body.watchMs ?? 0) < 2000) {
                        await (0, curator_1.learnFromReaction)(uid, body.postId, -0.08);
                    }
                }
                res.status(201).json({ ok: true });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/reactions', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const body = (0, errors_1.parse)(reactionSchema, req.body);
                if (body.source === 'detected' && body.confidence === undefined) {
                    throw new errors_1.HttpError(400, 'confidence_required_for_detected');
                }
                const post = await (0, pool_1.queryOne)('SELECT id, author_id FROM posts WHERE id = $1', [body.postId]);
                if (!post)
                    throw new errors_1.HttpError(404, 'post_not_found');
                const row = await (0, pool_1.queryOne)(`INSERT INTO reactions (user_id, post_id, type, source, input_method, confidence)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id, post_id, type, source, input_method, confidence, created_at`, [uid, body.postId, body.type, body.source, body.inputMethod, body.confidence ?? null]);
                const delta = body.type === 'dislike' ? -0.35 : body.type === 'save' || body.type === 'love' ? 0.35 : 0.2;
                await (0, curator_1.learnFromReaction)(uid, body.postId, delta);
                const notify = context_1.services.get('notifications.notify');
                if (notify && post.author_id !== uid && body.type !== 'dislike') {
                    await notify(post.author_id, 'reaction', `New ${body.type} reaction`, `Someone reacted with ${body.type} on your clip`, { postId: body.postId, reactionType: body.type }).catch(() => undefined);
                }
                if (body.type === 'dislike') {
                    const rerank = context_1.services.get('curator.rerankAndPush');
                    if (rerank)
                        await rerank(uid, {}, 'dislike_feedback').catch(() => undefined);
                }
                res.status(201).json(row);
            }
            catch (e) {
                next(e);
            }
        });
        r.get('/reactions/post/:postId', auth_1.requireAuth, async (req, res, next) => {
            try {
                const postId = req.params.postId;
                const rows = await (0, pool_1.query)(`SELECT type, count(*)::int AS n FROM reactions WHERE post_id = $1 GROUP BY type`, [postId]);
                const summary = {
                    replay: 0,
                    wow: 0,
                    haha: 0,
                    fire: 0,
                    save: 0,
                    clap: 0,
                    love: 0,
                    dislike: 0,
                    total: 0,
                };
                for (const r of rows) {
                    summary[r.type] = r.n;
                    summary.total += r.n;
                }
                res.json({ postId, summary });
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map