import { Router } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../../core/db/pool';
import { requireAuth, userId } from '../../core/middleware/auth';
import { HttpError, parse } from '../../core/middleware/errors';
import { services } from '../../core/modules/context';
import type { BackendModule } from '../../core/modules/types';

const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(600),
});

export const commentsModule: BackendModule = {
  id: 'comments',
  version: '1.0.0',
  dependsOn: ['feed'],
  migrationsDir: `${__dirname}/migrations`,
  register(app) {
    const r = Router();

    r.get('/posts/:postId/comments', requireAuth, async (req, res, next) => {
      try {
        const items = await query<any>(
          `SELECT c.id, c.post_id AS "postId", c.author_id AS "authorId", c.body,
                  c.created_at AS "createdAt", pr.handle, pr.display_name AS "displayName", pr.avatar_url AS "avatarUrl"
           FROM comments c
           JOIN profiles pr ON pr.user_id = c.author_id
           WHERE c.post_id = $1
           ORDER BY c.created_at DESC
           LIMIT 50`,
          [req.params.postId],
        );
        res.json({ items });
      } catch (e) {
        next(e);
      }
    });

    r.post('/posts/:postId/comments', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const { body } = parse(createCommentSchema, req.body);
        const post = await queryOne<{ id: string; author_id: string }>(
          'SELECT id, author_id FROM posts WHERE id = $1',
          [req.params.postId],
        );
        if (!post) throw new HttpError(404, 'post_not_found');

        const comment = await queryOne<any>(
          `INSERT INTO comments (post_id, author_id, body)
           VALUES ($1, $2, $3)
           RETURNING id, post_id AS "postId", author_id AS "authorId", body, created_at AS "createdAt"`,
          [post.id, uid, body],
        );

        const notify = services.get<
          (u: string, k: string, t: string, b: string, d?: Record<string, unknown>) => Promise<void>
        >('notifications.notify');
        if (notify && post.author_id !== uid) {
          await notify(post.author_id, 'comment', 'New comment', body.slice(0, 80), {
            postId: post.id,
            commentId: comment.id,
          }).catch(() => undefined);
        }

        res.status(201).json(comment);
      } catch (e) {
        next(e);
      }
    });

    r.delete('/posts/:postId/comments/:id', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        await query('DELETE FROM comments WHERE id = $1 AND post_id = $2 AND author_id = $3', [
          req.params.id,
          req.params.postId,
          uid,
        ]);
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
