"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.commentsModule = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const pool_1 = require("../../core/db/pool");
const auth_1 = require("../../core/middleware/auth");
const errors_1 = require("../../core/middleware/errors");
const context_1 = require("../../core/modules/context");
const createCommentSchema = zod_1.z.object({
    body: zod_1.z.string().trim().min(1).max(600),
});
exports.commentsModule = {
    id: 'comments',
    version: '1.0.0',
    dependsOn: ['feed'],
    migrationsDir: `${__dirname}/migrations`,
    register(app) {
        const r = (0, express_1.Router)();
        r.get('/posts/:postId/comments', auth_1.requireAuth, async (req, res, next) => {
            try {
                const items = await (0, pool_1.query)(`SELECT c.id, c.post_id AS "postId", c.author_id AS "authorId", c.body,
                  c.created_at AS "createdAt", pr.handle, pr.display_name AS "displayName", pr.avatar_url AS "avatarUrl"
           FROM comments c
           JOIN profiles pr ON pr.user_id = c.author_id
           WHERE c.post_id = $1
           ORDER BY c.created_at DESC
           LIMIT 50`, [req.params.postId]);
                res.json({ items });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/posts/:postId/comments', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const { body } = (0, errors_1.parse)(createCommentSchema, req.body);
                const post = await (0, pool_1.queryOne)('SELECT id, author_id FROM posts WHERE id = $1', [req.params.postId]);
                if (!post)
                    throw new errors_1.HttpError(404, 'post_not_found');
                const comment = await (0, pool_1.queryOne)(`INSERT INTO comments (post_id, author_id, body)
           VALUES ($1, $2, $3)
           RETURNING id, post_id AS "postId", author_id AS "authorId", body, created_at AS "createdAt"`, [post.id, uid, body]);
                const notify = context_1.services.get('notifications.notify');
                if (notify && post.author_id !== uid) {
                    await notify(post.author_id, 'comment', 'New comment', body.slice(0, 80), {
                        postId: post.id,
                        commentId: comment.id,
                    }).catch(() => undefined);
                }
                res.status(201).json(comment);
            }
            catch (e) {
                next(e);
            }
        });
        r.delete('/posts/:postId/comments/:id', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                await (0, pool_1.query)('DELETE FROM comments WHERE id = $1 AND post_id = $2 AND author_id = $3', [
                    req.params.id,
                    req.params.postId,
                    uid,
                ]);
                res.json({ ok: true });
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map