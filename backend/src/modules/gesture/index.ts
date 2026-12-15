import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../core/db/pool';
import { requireAuth, userId } from '../../core/middleware/auth';
import { parse } from '../../core/middleware/errors';
import type { BackendModule } from '../../core/modules/types';

const intentSchema = z.object({
  watchMs: z.number().min(0).max(600_000).default(0),
  clipDurationMs: z.number().min(1000).max(600_000).default(15000),
  gestureStart: z.enum(['tap', 'long_press', 'double_tap', 'air_swipe', 'pinch', 'hover']).default('long_press'),
  gazeOnScreenRatio: z.number().min(0).max(1).default(0.8),
  mood: z.string().max(32).optional(),
});

export const gestureModule: BackendModule = {
  id: 'gesture',
  version: '1.0.0',
  dependsOn: ['feed'],
  register(app) {
    const r = Router();

    r.post('/intent/predict', requireAuth, async (req, res, next) => {
      try {
        const body = parse(intentSchema, req.body);
        const completion = Math.min(1, (body.watchMs ?? 0) / (body.clipDurationMs ?? 15000));

        const scores: Record<string, number> = {
          react_radial: body.gestureStart === 'long_press' ? 0.55 : 0.2,
          save: completion > 0.75 ? 0.45 : 0.15,
          replay: completion > 0.9 ? 0.35 : 0.1,
          skip: (body.gazeOnScreenRatio ?? 0.8) < 0.35 ? 0.6 : 0.08,
        };
        if (body.gestureStart === 'air_swipe') scores.skip = 0.72;
        if (body.gestureStart === 'pinch') scores.save = 0.78;

        const sum = Object.values(scores).reduce((a, b) => a + b, 0);
        const probabilities = Object.fromEntries(
          Object.entries(scores).map(([k, v]) => [k, Number((v / sum).toFixed(3))]),
        );
        const topAction = Object.entries(probabilities).sort((a, b) => b[1] - a[1])[0][0];
        const suggestedReaction =
          topAction === 'save'
            ? 'save'
            : body.mood === 'joyful'
              ? 'fire'
              : body.mood === 'relaxed'
                ? 'love'
                : 'wow';

        res.json({
          topAction,
          suggestedReaction,
          probabilities,
        });
      } catch (e) {
        next(e);
      }
    });

    r.get('/me/saved', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const rows = await query<any>(
          `SELECT p.id, p.caption, p.tags, p.created_at,
                  pr.handle, pr.display_name, pr.avatar_url,
                  m.url AS media_url, m.thumbnail_url, m.duration_ms
           FROM reactions r
           JOIN posts p ON p.id = r.post_id
           JOIN profiles pr ON pr.user_id = p.author_id
           LEFT JOIN LATERAL (SELECT url, thumbnail_url, duration_ms FROM media WHERE post_id = p.id LIMIT 1) m ON true
           WHERE r.user_id = $1 AND r.type = 'save'
           ORDER BY r.created_at DESC
           LIMIT 50`,
          [uid],
        );
        res.json({ items: rows });
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
