import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MODULES, loadModules, MODULES } from '../src/modules/registry';
import { resolveModules } from '../src/core/modules/resolve';

test('loadModules includes all default modules and resolves dependencies cleanly', () => {
  const loaded = loadModules('');
  assert.deepEqual(
    loaded.map((m) => m.id),
    DEFAULT_MODULES,
  );
  assert.ok(!loaded.some((m) => m.id === 'comments' || m.id === 'share'));

  const all = loadModules('all');
  assert.equal(all.length, MODULES.length);
  assert.ok(all.some((m) => m.id === 'comments'));
  assert.ok(all.some((m) => m.id === 'share'));
});

test('resolveModules fails loudly when a required dependency is missing', () => {
  assert.throws(
    () => resolveModules(MODULES, new Set(['calling'])),
    /needs|missing|disabled/i,
  );
});
