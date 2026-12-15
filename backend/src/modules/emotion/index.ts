import { Router } from 'express';
import { z } from 'zod';
import { config } from '../../core/config';
import { query } from '../../core/db/pool';
import { requireAuth, userId } from '../../core/middleware/auth';
import { HttpError, parse } from '../../core/middleware/errors';
import { services } from '../../core/modules/context';
import type { BackendModule } from '../../core/modules/types';
import { learnFromReaction } from '../curator/curator';
import { inferEmotion } from './fusion';
import { estimateHeartRateFromGreen } from './rppg';

const rppgSchema = z.object({
  fps: z.number().min(10).max(120),
  green: z.array(z.number()).min(30).max(2000),
});

const inferSchema = z.object({
  postId: z.string().uuid(),
  watchCompletion: z.number().min(0).max(1).optional(),
  face: z
    .object({
      smile: z.number().min(0).max(1).optional(),
      browFurrow: z.number().min(0).max(1).optional(),
      eyeWiden: z.number().min(0).max(1).optional(),
      mouthOpen: z.number().min(0).max(1).optional(),
    })
    .optional(),
  gaze: z
    .object({
      onScreenRatio: z.number().min(0).max(1).optional(),
      fixationMs: z.number().min(0).max(600000).optional(),
    })
    .optional(),
  heartRate: z
    .object({
      bpm: z.number().min(35).max(220).optional(),
      baselineBpm: z.number().min(35).max(150).optional(),
      source: z.enum(['wearable', 'rppg']).optional(),
      quality: z.number().min(0).max(1).optional(),
      rppgTrace: rppgSchema.optional(),
    })
    .optional(),
});

async function requireBiometricConsent(uid: string): Promise<void> {
  const hasConsent = services.get<(u: string, k: string) => Promise<boolean>>(
    'permissions.hasConsent',
  );
  if (hasConsent) {
    const ok = await hasConsent(uid, 'biometrics');
    if (!ok) {
      throw new HttpError(403, 'biometrics_consent_required', 'Biometrics consent is disabled.');
    }
  }
}

export const emotionModule: BackendModule = {
  id: 'emotion',
  version: '1.0.0',
  dependsOn: ['feed', 'permissions'],
  register(app) {
    const r = Router();

    r.post('/emotion/rppg', requireAuth, async (req, res, next) => {
      try {
        await requireBiometricConsent(userId(req));
        const body = parse(rppgSchema, req.body);
        const result = estimateHeartRateFromGreen(body.fps, body.green);
        res.json({ ...result, privacy: 'transient_memory_only' });
      } catch (e) {
        next(e);
      }
    });

    r.post('/emotion/infer', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        await requireBiometricConsent(uid);
        const body = parse(inferSchema, req.body);

        let hrBpm = body.heartRate?.bpm;
        let hrQuality = body.heartRate?.quality;
        if (body.heartRate?.rppgTrace) {
          const est = estimateHeartRateFromGreen(
            body.heartRate.rppgTrace.fps,
            body.heartRate.rppgTrace.green,
          );
          hrBpm = est.bpm;
          hrQuality = est.quality;
        }

        const out = inferEmotion({
          watchCompletion: body.watchCompletion,
          face: body.face,
          gaze: body.gaze,
          heartRate: hrBpm
            ? {
                bpm: hrBpm,
                baselineBpm: body.heartRate?.baselineBpm,
                quality: hrQuality,
              }
            : undefined,
        });

        await query(
          `INSERT INTO emotion_signals (user_id, post_id, label, confidence, signals_used, model_version)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [uid, body.postId, out.label, out.confidence, out.signalsUsed, out.modelVersion],
        );

        let recorded = false;
        if (out.label !== 'neutral' && out.confidence >= config.emotion.confidenceThreshold) {
          recorded = true;
          const reactionType = out.label === 'liked' ? 'love' : 'dislike';
          await query(
            `INSERT INTO reactions (user_id, post_id, type, source, input_method, confidence)
             VALUES ($1, $2, $3, 'detected', 'emotion', $4)`,
            [uid, body.postId, reactionType, out.confidence],
          );
          await learnFromReaction(uid, body.postId, out.label === 'liked' ? 0.25 : -0.35);

          if (out.label === 'disliked') {
            const rerank = services.get<(u: string, c: any, r: string) => Promise<void>>(
              'curator.rerankAndPush',
            );
            if (rerank) await rerank(uid, {}, 'emotion_dislike').catch(() => undefined);
          }
        }

        res.json({
          label: out.label,
          confidence: out.confidence,
          signalsUsed: out.signalsUsed,
          modelVersion: out.modelVersion,
          heartRateBpm: hrBpm ?? null,
          recorded,
          ui: {
            bloom: out.label === 'liked' && recorded,
            haptic: recorded ? 'soft' : 'none',
          },
        });
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
