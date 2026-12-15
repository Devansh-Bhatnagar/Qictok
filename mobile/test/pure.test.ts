import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MOBILE_MODULES } from '../src/modules/modules.config';
import { parseEnabled, resolveModules } from '../src/modules/resolve';
import { parseQuery } from '../src/core/ai/queryParser';
import { runOnDeviceEmotionFusion } from '../src/core/ai/emotionModel';
import { predictIntentLocal } from '../src/core/ai/intentModel';
import { estimateBpmFromGreenChannel } from '../src/core/ai/rppg';

test('mobile module resolver loads defaults and rejects missing dependency', () => {
  const mods = [
    { id: 'core', dependsOn: [] },
    { id: 'core-auth', dependsOn: ['core'] },
    { id: 'chat', dependsOn: ['core-auth'] },
    { id: 'calling', dependsOn: ['core-auth', 'chat'] },
  ];
  const resolved = resolveModules(mods, parseEnabled('', { core: true, 'core-auth': true, chat: true, calling: true }));
  assert.deepEqual(
    resolved.map((m) => m.id),
    ['core', 'core-auth', 'chat', 'calling'],
  );
  assert.throws(
    () => resolveModules(mods, new Set(['core', 'calling'])),
    /needs/i,
  );
  assert.ok(DEFAULT_MOBILE_MODULES.feed);
});

test('on-device voice query parser extracts topics, wants, and place hints', () => {
  const parsed = parseQuery('Show me travel creators filming mountain sunrises in Kedarkantha', [
    'Kedarkantha',
    'Tokyo',
  ]);
  assert.ok(parsed.topics.includes('travel'));
  assert.ok(parsed.topics.includes('mountains'));
  assert.ok(parsed.topics.includes('sunrise'));
  assert.ok(parsed.wants.includes('creators'));
  assert.deepEqual(parsed.placeHints, ['Kedarkantha']);
});

test('on-device emotion fusion & rPPG estimate liked + accurate pulse', () => {
  const res = runOnDeviceEmotionFusion({
    smile: 0.9,
    browFurrow: 0.05,
    eyeWiden: 0.4,
    gazeOnScreenRatio: 0.95,
    watchCompletion: 0.9,
    heartRateBpm: 78,
    baselineBpm: 66,
  });
  assert.equal(res.label, 'liked');
  assert.ok(res.confidence >= 0.8);

  const fps = 30;
  const green: number[] = [];
  for (let i = 0; i < fps * 10; i++) green.push(120 + Math.sin((2 * Math.PI * 1.2 * i) / fps));
  const bpm = estimateBpmFromGreenChannel(fps, green);
  assert.ok(Math.abs(bpm - 72) <= 2);
});

test('on-device gesture intent predictor handles air swipe & long press', () => {
  assert.equal(
    predictIntentLocal({ watchMs: 2000, clipDurationMs: 15000, gesture: 'air_swipe', gazeOnScreenRatio: 0.8 }).topAction,
    'skip',
  );
  assert.equal(
    predictIntentLocal({ watchMs: 8000, clipDurationMs: 15000, gesture: 'long_press', gazeOnScreenRatio: 0.9 }).topAction,
    'react_radial',
  );
});
