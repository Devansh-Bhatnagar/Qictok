"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emotionModule = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const config_1 = require("../../core/config");
const pool_1 = require("../../core/db/pool");
const auth_1 = require("../../core/middleware/auth");
const errors_1 = require("../../core/middleware/errors");
const context_1 = require("../../core/modules/context");
const curator_1 = require("../curator/curator");
const fusion_1 = require("./fusion");
const rppg_1 = require("./rppg");
const rppgSchema = zod_1.z.object({
    fps: zod_1.z.number().min(10).max(120),
    green: zod_1.z.array(zod_1.z.number()).min(30).max(2000),
});
const inferSchema = zod_1.z.object({
    postId: zod_1.z.string().uuid(),
    watchCompletion: zod_1.z.number().min(0).max(1).optional(),
    face: zod_1.z
        .object({
        smile: zod_1.z.number().min(0).max(1).optional(),
        browFurrow: zod_1.z.number().min(0).max(1).optional(),
        eyeWiden: zod_1.z.number().min(0).max(1).optional(),
        mouthOpen: zod_1.z.number().min(0).max(1).optional(),
    })
        .optional(),
    gaze: zod_1.z
        .object({
        onScreenRatio: zod_1.z.number().min(0).max(1).optional(),
        fixationMs: zod_1.z.number().min(0).max(600000).optional(),
    })
        .optional(),
    heartRate: zod_1.z
        .object({
        bpm: zod_1.z.number().min(35).max(220).optional(),
        baselineBpm: zod_1.z.number().min(35).max(150).optional(),
        source: zod_1.z.enum(['wearable', 'rppg']).optional(),
        quality: zod_1.z.number().min(0).max(1).optional(),
        rppgTrace: rppgSchema.optional(),
    })
        .optional(),
});
async function requireBiometricConsent(uid) {
    const hasConsent = context_1.services.get('permissions.hasConsent');
    if (hasConsent) {
        const ok = await hasConsent(uid, 'biometrics');
        if (!ok) {
            throw new errors_1.HttpError(403, 'biometrics_consent_required', 'Biometrics consent is disabled.');
        }
    }
}
exports.emotionModule = {
    id: 'emotion',
    version: '1.0.0',
    dependsOn: ['feed', 'permissions'],
    register(app) {
        const r = (0, express_1.Router)();
        r.post('/emotion/rppg', auth_1.requireAuth, async (req, res, next) => {
            try {
                await requireBiometricConsent((0, auth_1.userId)(req));
                const body = (0, errors_1.parse)(rppgSchema, req.body);
                const result = (0, rppg_1.estimateHeartRateFromGreen)(body.fps, body.green);
                res.json({ ...result, privacy: 'transient_memory_only' });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/emotion/infer', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                await requireBiometricConsent(uid);
                const body = (0, errors_1.parse)(inferSchema, req.body);
                let hrBpm = body.heartRate?.bpm;
                let hrQuality = body.heartRate?.quality;
                if (body.heartRate?.rppgTrace) {
                    const est = (0, rppg_1.estimateHeartRateFromGreen)(body.heartRate.rppgTrace.fps, body.heartRate.rppgTrace.green);
                    hrBpm = est.bpm;
                    hrQuality = est.quality;
                }
                const out = (0, fusion_1.inferEmotion)({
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
                await (0, pool_1.query)(`INSERT INTO emotion_signals (user_id, post_id, label, confidence, signals_used, model_version)
           VALUES ($1, $2, $3, $4, $5, $6)`, [uid, body.postId, out.label, out.confidence, out.signalsUsed, out.modelVersion]);
                let recorded = false;
                if (out.label !== 'neutral' && out.confidence >= config_1.config.emotion.confidenceThreshold) {
                    recorded = true;
                    const reactionType = out.label === 'liked' ? 'love' : 'dislike';
                    await (0, pool_1.query)(`INSERT INTO reactions (user_id, post_id, type, source, input_method, confidence)
             VALUES ($1, $2, $3, 'detected', 'emotion', $4)`, [uid, body.postId, reactionType, out.confidence]);
                    await (0, curator_1.learnFromReaction)(uid, body.postId, out.label === 'liked' ? 0.25 : -0.35);
                    if (out.label === 'disliked') {
                        const rerank = context_1.services.get('curator.rerankAndPush');
                        if (rerank)
                            await rerank(uid, {}, 'emotion_dislike').catch(() => undefined);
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
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map