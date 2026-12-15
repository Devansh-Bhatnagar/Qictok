import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { config } from '../src/core/config';
import { buildIceServers } from '../src/modules/calling/ice';

test('buildIceServers includes STUN and HMAC TURN credentials when configured', () => {
  const prevUrls = [...config.calls.turnUrls];
  const prevSecret = config.calls.turnSecret;
  config.calls.turnUrls = ['turn:turn.qictok.example:3478'];
  config.calls.turnSecret = 'super-secret-turn-key';

  try {
    const servers = buildIceServers('user-123', 1_700_000_000);
    assert.ok(servers.length >= 2);
    const turn = servers.find((s) => s.username);
    assert.ok(turn);
    assert.equal(turn!.username, `${1_700_000_000 + config.calls.turnTtlSeconds}:user-123`);
    const expectedCred = crypto
      .createHmac('sha1', 'super-secret-turn-key')
      .update(turn!.username!)
      .digest('base64');
    assert.equal(turn!.credential, expectedCred);
  } finally {
    config.calls.turnUrls = prevUrls;
    config.calls.turnSecret = prevSecret;
  }
});
