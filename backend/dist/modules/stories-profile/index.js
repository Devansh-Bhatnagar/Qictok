"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.storiesProfileModule = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const pool_1 = require("../../core/db/pool");
const seedData_1 = require("../../core/db/seedData");
const auth_1 = require("../../core/middleware/auth");
const errors_1 = require("../../core/middleware/errors");
const context_1 = require("../../core/modules/context");
const createStorySchema = zod_1.z.object({
    caption: zod_1.z.string().max(200).default(''),
    mediaUrl: zod_1.z.string().url().max(600),
    kind: zod_1.z.enum(['video', 'image']).default('video'),
});
exports.storiesProfileModule = {
    id: 'stories-profile',
    version: '1.0.0',
    dependsOn: ['core-auth', 'feed'],
    register(app) {
        const r = (0, express_1.Router)();
        r.get('/profiles/:handle', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const handle = req.params.handle;
                const p = await (0, pool_1.queryOne)(`SELECT user_id, handle, display_name, avatar_url, bio, followers_count, following_count
           FROM profiles WHERE handle = $1`, [handle]);
                if (!p)
                    throw new errors_1.HttpError(404, 'profile_not_found');
                const isFollowingRow = await (0, pool_1.queryOne)('SELECT EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND followee_id = $2) AS exists', [uid, p.user_id]);
                const followersDisplay = Math.max(Number(p.followers_count ?? 0), seedData_1.followerCounts[p.handle] ?? 0);
                const posts = await (0, pool_1.query)(`SELECT po.id, po.caption, po.tags, po.created_at,
                  m.url AS media_url, m.thumbnail_url, m.duration_ms
           FROM posts po
           LEFT JOIN LATERAL (SELECT url, thumbnail_url, duration_ms FROM media WHERE post_id = po.id LIMIT 1) m ON true
           WHERE po.author_id = $1
           ORDER BY po.created_at DESC
           LIMIT 30`, [p.user_id]);
                res.json({
                    profile: {
                        ...p,
                        followers_count: followersDisplay,
                        isFollowing: Boolean(isFollowingRow?.exists),
                        isMe: p.user_id === uid,
                    },
                    arCards: [
                        { id: 'ar-1', title: 'Top Moments', subtitle: '3D memory reel', badge: 'AR' },
                        { id: 'ar-2', title: 'Places', subtitle: 'Geo pins & sunrise trails', badge: 'MAP' },
                    ],
                    highlights: [
                        { id: 'hl-1', title: 'Tokyo', coverTag: 'travel' },
                        { id: 'hl-2', title: 'Night Eats', coverTag: 'street_food' },
                        { id: 'hl-3', title: 'Moods', coverTag: 'sunset' },
                    ],
                    posts,
                });
            }
            catch (e) {
                next(e);
            }
        });
        r.get('/profiles/:handle/posts', auth_1.requireAuth, async (req, res, next) => {
            try {
                const handle = req.params.handle;
                const p = await (0, pool_1.queryOne)('SELECT user_id FROM profiles WHERE handle = $1', [handle]);
                if (!p)
                    throw new errors_1.HttpError(404, 'profile_not_found');
                const posts = await (0, pool_1.query)(`SELECT po.id, po.caption, po.tags, po.created_at,
                  m.url AS media_url, m.thumbnail_url, m.duration_ms
           FROM posts po
           LEFT JOIN LATERAL (SELECT url, thumbnail_url, duration_ms FROM media WHERE post_id = po.id LIMIT 1) m ON true
           WHERE po.author_id = $1 ORDER BY po.created_at DESC LIMIT 40`, [p.user_id]);
                res.json({ items: posts });
            }
            catch (e) {
                next(e);
            }
        });
        r.get('/stories', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const rows = await (0, pool_1.query)(`SELECT s.id, s.author_id, s.caption, s.created_at, s.expires_at,
                  pr.handle, pr.display_name, pr.avatar_url,
                  m.url AS media_url, m.kind AS media_kind,
                  EXISTS(SELECT 1 FROM story_views sv WHERE sv.story_id = s.id AND sv.viewer_id = $1) AS seen
           FROM stories s
           JOIN profiles pr ON pr.user_id = s.author_id
           LEFT JOIN LATERAL (SELECT url, kind FROM media WHERE story_id = s.id LIMIT 1) m ON true
           WHERE s.expires_at > now()
           ORDER BY (s.author_id = $1) DESC, s.created_at DESC`, [uid]);
                res.json({
                    rings: rows.map((row) => ({
                        storyId: row.id,
                        authorId: row.author_id,
                        handle: row.handle,
                        displayName: row.display_name,
                        avatarUrl: row.avatar_url,
                        caption: row.caption,
                        mediaUrl: row.media_url,
                        mediaKind: row.media_kind ?? 'video',
                        seen: row.seen,
                        isMine: row.author_id === uid,
                        expiresAt: row.expires_at,
                    })),
                });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/stories', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const body = (0, errors_1.parse)(createStorySchema, req.body);
                const story = await (0, pool_1.withTransaction)(async (client) => {
                    const s = await client.query('INSERT INTO stories (author_id, caption) VALUES ($1, $2) RETURNING id, expires_at', [uid, body.caption]);
                    await client.query('INSERT INTO media (story_id, kind, url) VALUES ($1, $2, $3)', [s.rows[0].id, body.kind, body.mediaUrl]);
                    return s.rows[0];
                });
                res.status(201).json({ id: story.id, caption: body.caption, expiresAt: story.expires_at });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/stories/:id/view', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                await (0, pool_1.query)('INSERT INTO story_views (story_id, viewer_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.params.id, uid]);
                res.json({ ok: true });
            }
            catch (e) {
                next(e);
            }
        });
        r.get('/follows/following', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const rows = await (0, pool_1.query)(`SELECT pr.user_id AS id, pr.handle, pr.display_name AS "displayName", pr.avatar_url AS "avatarUrl"
           FROM follows f
           JOIN profiles pr ON pr.user_id = f.followee_id
           WHERE f.follower_id = $1
           ORDER BY pr.display_name ASC`, [uid]);
                res.json({ items: rows });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/follows/:userId', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const target = req.params.userId;
                if (uid === target)
                    throw new errors_1.HttpError(400, 'cannot_follow_self');
                await (0, pool_1.withTransaction)(async (client) => {
                    const ins = await client.query('INSERT INTO follows (follower_id, followee_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [uid, target]);
                    if ((ins.rowCount ?? 0) > 0) {
                        await client.query('UPDATE profiles SET following_count = following_count + 1 WHERE user_id = $1', [uid]);
                        await client.query('UPDATE profiles SET followers_count = followers_count + 1 WHERE user_id = $1', [target]);
                    }
                });
                const notify = context_1.services.get('notifications.notify');
                if (notify) {
                    await notify(target, 'follow', 'New follower', 'Started following you on QICTOK', {
                        followerId: uid,
                    }).catch(() => undefined);
                }
                res.json({ ok: true, following: true });
            }
            catch (e) {
                next(e);
            }
        });
        r.delete('/follows/:userId', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const target = req.params.userId;
                await (0, pool_1.withTransaction)(async (client) => {
                    const del = await client.query('DELETE FROM follows WHERE follower_id = $1 AND followee_id = $2', [uid, target]);
                    if ((del.rowCount ?? 0) > 0) {
                        await client.query('UPDATE profiles SET following_count = GREATEST(0, following_count - 1) WHERE user_id = $1', [uid]);
                        await client.query('UPDATE profiles SET followers_count = GREATEST(0, followers_count - 1) WHERE user_id = $1', [target]);
                    }
                });
                res.json({ ok: true, following: false });
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map