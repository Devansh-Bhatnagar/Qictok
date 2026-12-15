import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryOtpStore } from '../src/modules/core-auth/otpStore';

test('memory OTP store creates, verifies once, and enforces max attempts', async () => {
  const store = createMemoryOtpStore();
  await store.create('+919000000001', '654321', 300);

  assert.equal(await store.verify('+919000000001', '000000', 5), false);
  assert.equal(await store.verify('+919000000001', '654321', 5), true);
  // Cannot reuse after consumption
  assert.equal(await store.verify('+919000000001', '654321', 5), false);
});

test('memory OTP store blocks verification after maxAttempts', async () => {
  const store = createMemoryOtpStore();
  await store.create('+919000000002', '112233', 300);
  assert.equal(await store.verify('+919000000002', '999999', 2), false);
  assert.equal(await store.verify('+919000000002', '888888', 2), false);
  assert.equal(await store.verify('+919000000002', '112233', 2), false);
});
