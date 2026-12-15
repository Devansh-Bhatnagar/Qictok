import { Router } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../../core/db/pool';
import { requireAuth, userId } from '../../core/middleware/auth';
import { HttpError, parse } from '../../core/middleware/errors';
import { services } from '../../core/modules/context';
import type { BackendModule } from '../../core/modules/types';
import { curateFeed, learnFromReaction, type Mood } from '../curator/curator';

const REACTION_TYPES = ['replay', 'wow', 'haha', 'fire', 'save', 'clap', 'love', 'dislike'] as const;
const INPUT_METHODS = ['tap', 'long_press', 'air_swipe', 'pinch', 'neural_intent', 'emotion'] as const;

const feedQuerySchema = z.object({
  mood: z.enum(['relaxed', 'focused', 'joyful', 'curious', 'tired']).optional(),
  localHour: z.coerce.number().int().min(0).max(23).optional(),
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
  locationType: z.enum(['home', 'commute', 'work', 'outdoors', 'unknown']).optional(),
  limit: z.coerce.number().int().min(1).max(30).optional(),
  cursor: z.string().optional(),
});

const feedEventSchema = z.object({
  postId: z.string().uuid().optional(),
  event: z.enum(['impression', 'watch', 'skip', 'rewatch', 'open_profile', 'search', 'rerank']),
  watchMs: z.number().int().min(0).max(3600_000).optional(),
  mood: z.string().max(32).optional(),
  context: z.record(z.unknown()).optional(),
});

const reactionSchema = z.object({
  postId: z.string().uuid(),
  type: z.enum(REACTION_TYPES),
  source: z.enum(['explicit', 'detected']).default('explicit'),
  inputMethod: z.enum(INPUT_METHODS).default('tap'),
  confidence: z.number().min(0).max(1).optional(),
});

export const feedModule: BackendModule = {
  id: 'feed',
  version: '1.0.0',
  dependsOn: ['curator', 'core-auth'],
  register(app) {
    const r = Router();

    r.get('/feed', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const q = parse(feedQuerySchema, req.query);
        const result = await curateFeed({
          userId: uid,
          mood: q.mood as Mood | undefined,
          localHour: q.localHour,
          dayOfWeek: q.dayOfWeek,
          locationType: q.locationType,
          limit: q.limit,
          cursor: q.cursor,
        });
        res.json(result);
      } catch (e) {
        next(e);
      }
    });

    r.post('/feed/events', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const body = parse(feedEventSchema, req.body);
        await query(
          `INSERT INTO feed_events (user_id, post_id, event, watch_ms, mood, context)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            uid,
            body.postId ?? null,
            body.event,
            body.watchMs ?? null,
            body.mood ?? null,
            JSON.stringify(body.context ?? {}),
          ],
        );
        if (body.postId) {
          if (body.event === 'rewatch') await learnFromReaction(uid, body.postId, 0.15);
          if (body.event === 'skip' && (body.watchMs ?? 0) < 2000) {
            await learnFromReaction(uid, body.postId, -0.08);
          }
        }
        res.status(201).json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    r.post('/reactions', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const body = parse(reactionSchema, req.body);
        if (body.source === 'detected' && body.confidence === undefined) {
          throw new HttpError(400, 'confidence_required_for_detected');
        }
        const post = await queryOne<{ id: string; author_id: string }>(
          'SELECT id, author_id FROM posts WHERE id = $1',
          [body.postId],
        );
        if (!post) throw new HttpError(404, 'post_not_found');

        const row = await queryOne<any>(
          `INSERT INTO reactions (user_id, post_id, type, source, input_method, confidence)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id, post_id, type, source, input_method, confidence, created_at`,
          [uid, body.postId, body.type, body.source, body.inputMethod, body.confidence ?? null],
        );

        const delta = body.type === 'dislike' ? -0.35 : body.type === 'save' || body.type === 'love' ? 0.35 : 0.2;
        await learnFromReaction(uid, body.postId, delta);

        const notify = services.get<
          (u: string, k: string, t: string, b: string, d?: Record<string, unknown>) => Promise<void>
        >('notifications.notify');
        if (notify && post.author_id !== uid && body.type !== 'dislike') {
          await notify(
            post.author_id,
            'reaction',
            `New ${body.type} reaction`,
            `Someone reacted with ${body.type} on your clip`,
            { postId: body.postId, reactionType: body.type },
          ).catch(() => undefined);
        }

        if (body.type === 'dislike') {
          const rerank = services.get<(u: string, c: any, r: string) => Promise<void>>(
            'curator.rerankAndPush',
          );
          if (rerank) await rerank(uid, {}, 'dislike_feedback').catch(() => undefined);
        }

        res.status(201).json(row);
      } catch (e) {
        next(e);
      }
    });

    r.get('/reactions/post/:postId', requireAuth, async (req, res, next) => {
      try {
        const postId = req.params.postId;
        const rows = await query<{ type: string; n: number }>(
          `SELECT type, count(*)::int AS n FROM reactions WHERE post_id = $1 GROUP BY type`,
          [postId],
        );
        const summary: Record<string, number> = {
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
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
