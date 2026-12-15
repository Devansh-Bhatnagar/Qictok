import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../../core/db/pool';
import { requireAuth, userId } from '../../core/middleware/auth';
import { parse } from '../../core/middleware/errors';
import type { BackendModule } from '../../core/modules/types';

const putInterestsSchema = z.object({
  tags: z
    .array(z.string().trim().min(1).max(32).regex(/^[a-z0-9_ -]+$/i))
    .min(1)
    .max(20),
});

export const AVAILABLE_INTERESTS = [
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

export const onboardingModule: BackendModule = {
  id: 'onboarding',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  register(app) {
    const r = Router();

    r.get('/me/interests', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const rows = await query<{ tag: string; weight: number }>(
          'SELECT tag, weight FROM interests WHERE user_id = $1 ORDER BY weight DESC, tag ASC',
          [uid],
        );
        res.json({
          interests: rows.map((x) => x.tag),
          weights: rows,
          available: AVAILABLE_INTERESTS,
        });
      } catch (e) {
        next(e);
      }
    });

    r.put('/me/interests', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const { tags } = parse(putInterestsSchema, req.body);
        const normalized = Array.from(
          new Set(tags.map((t) => t.toLowerCase().replace(/\s+/g, '_'))),
        );
        await withTransaction(async (client) => {
          await client.query('DELETE FROM interests WHERE user_id = $1', [uid]);
          for (let i = 0; i < normalized.length; i++) {
            const weight = Math.max(1.0, 2.0 - i * 0.15);
            await client.query(
              'INSERT INTO interests (user_id, tag, weight) VALUES ($1, $2, $3) ON CONFLICT (user_id, tag) DO UPDATE SET weight = EXCLUDED.weight, updated_at = now()',
              [uid, normalized[i], weight],
            );
          }
          await client.query(
            'UPDATE profiles SET onboarded = true, updated_at = now() WHERE user_id = $1',
            [uid],
          );
        });
        res.json({ ok: true, interests: normalized, onboarded: true });
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
