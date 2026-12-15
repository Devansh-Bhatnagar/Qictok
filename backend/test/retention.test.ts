import test from 'node:test';
import assert from 'node:assert/strict';
import { computeRetentionDates, isEligibleForPurge } from '../src/modules/chat/retention';
import { estimateHeartRateFromGreen } from '../src/modules/emotion/rppg';
import { inferEmotion } from '../src/modules/emotion/fusion';

test('chat retention computes expiresAt + 45d purgeAfter and respects legal hold', () => {
  const t0 = new Date('2026-01-01T00:00:00.000Z');
  const r = computeRetentionDates(86400, 45, t0);
  assert.equal(r.expiresAt?.toISOString(), '2026-01-02T00:00:00.000Z');
  assert.equal(r.purgeAfter?.toISOString(), '2026-02-16T00:00:00.000Z');

  assert.equal(isEligibleForPurge(r.purgeAfter, false, new Date('2026-02-17T00:00:00.000Z')), true);
  assert.equal(isEligibleForPurge(r.purgeAfter, true, new Date('2026-02-17T00:00:00.000Z')), false);
});

test('rPPG estimator extracts 72 BPM from 1.2 Hz synthetic green trace', () => {
  const fps = 30;
  const green: number[] = [];
  for (let i = 0; i < fps * 10; i++) {
    green.push(120 + 0.8 * Math.sin((2 * Math.PI * 1.2 * i) / fps));
  }
  const est = estimateHeartRateFromGreen(fps, green);
  assert.ok(Math.abs(est.bpm - 72) <= 2, `Expected ~72 BPM, got ${est.bpm}`);
});

test('emotion fusion classifies high smile + high gaze + elevated HR as liked', () => {
  const out = inferEmotion({
    watchCompletion: 0.95,
    face: { smile: 0.9, browFurrow: 0.05, eyeWiden: 0.3 },
    gaze: { onScreenRatio: 0.95, fixationMs: 5000 },
    heartRate: { bpm: 80, baselineBpm: 66, quality: 0.9 },
  });
  assert.equal(out.label, 'liked');
  assert.ok(out.confidence >= 0.8);
});
