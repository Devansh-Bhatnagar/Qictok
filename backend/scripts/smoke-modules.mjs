import WebSocket from 'ws';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

const API = process.env.API ?? 'http://localhost:4000';
const DB = process.env.DATABASE_URL ?? 'postgres://qictok:qictok@localhost:5432/qictok';
const ADMIN = process.env.ADMIN_TOKEN ?? 'dev-admin-token-123';
let failures = 0;
const ok = (cond, label, extra = '') => { console.log(` ${cond ? 'PASS' : 'FAIL'} ${label}${extra ? ' ' + extra : ''}`); if (!cond) failures++; };
async function call(method, path, token, body, headers = {}) {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  return { status: r.status, json };
}
async function login(phone) {
  await call('POST', '/auth/otp/request', null, { phone });
  const r = await call('POST', '/auth/otp/verify', null, { phone, code: '123456' });
  return { token: r.json.accessToken, id: r.json.user.id, handle: r.json.user.handle };
}
function socket(token) {
  const ws = new WebSocket(`${API.replace('http', 'ws')}/ws?token=${token}`);
  const events = [];
  ws.on('message', (d) => { try { events.push(JSON.parse(String(d))); } catch { } });
  const waitFor = (type, ms = 15000) => new Promise((resolve) => {
    const t0 = Date.now();
    const tick = () => { const e = events.find((x) => x.type === type); if (e) return resolve(e); if (Date.now() - t0 > ms) return resolve(null); setTimeout(tick, 100); };
    tick();
  });
  return new Promise((res) => ws.on('open', () => res({ ws, events, waitFor })));
}

const a = await login('+919000000001');
const b = await login('+919000000003');
console.log(`== logged in @${a.handle} and @${b.handle}`);
const wa = await socket(a.token); const wb = await socket(b.token);

console.log('== onboarding / settings / account');
ok((await call('PUT', '/me/interests', a.token, { tags: ['travel', 'music'] })).status < 300, 'PUT /me/interests');
ok(Array.isArray((await call('GET', '/me/interests', a.token)).json.interests ?? (await call('GET', '/me/interests', a.token)).json), 'GET /me/interests');
const st = await call('GET', '/settings', a.token); ok(st.status === 200, 'GET /settings', JSON.stringify(st.json).slice(0, 80));
const ex = await call('GET', '/me/export', a.token); ok(ex.status === 200 && ex.json.data?.profile !== undefined, 'GET /me/export (download my data)');

console.log('== chat');
await call('PUT', '/me/chat-settings', b.token, { whoCanMessage: 'everyone', whoCanCall: 'everyone' });
const conv = await call('POST', '/chat/conversations', a.token, { userId: b.id });
ok(conv.status === 201 || conv.status === 200, 'start conversation', `status=${conv.json.status ?? conv.json.memberStatus ?? ''}`);
const cid = conv.json.id;
const reqs = await call('GET', '/chat/conversations?filter=requests', b.token);
const accept = await call('POST', `/chat/conversations/${cid}/accept`, b.token);
ok(accept.status < 300, 'recipient accepts request (16.D)', `requests seen=${JSON.stringify(reqs.json).includes(cid)}`);
const clientMsgId = randomUUID();
const m1 = await call('POST', `/chat/conversations/${cid}/messages`, a.token, { type: 'text', body: 'Hello from the smoke test', clientMsgId });
const m1b = await call('POST', `/chat/conversations/${cid}/messages`, a.token, { type: 'text', body: 'Hello from the smoke test', clientMsgId });
ok(m1.status === 201 && m1b.json.id === m1.json.id, 'send text, idempotent by clientMsgId');
ok(!!(await wb.waitFor('message:new')), 'recipient got message:new over WebSocket');
const unread = await call('GET', '/chat/unread-count', b.token); ok(unread.json.count >= 1 || unread.json.unread >= 1, 'unread count', JSON.stringify(unread.json));
ok((await call('POST', `/chat/conversations/${cid}/read`, b.token)).status < 300, 'mark read (17.C)');
const timer = await call('PATCH', `/chat/conversations/${cid}`, a.token, { autoDeleteSeconds: 86400 });
ok(timer.status < 300, 'set auto-delete timer 24 hours (17.H)');
const m2 = await call('POST', `/chat/conversations/${cid}/messages`, a.token, { type: 'text', body: 'This one expires', clientMsgId: randomUUID() });
ok(!!m2.json.expiresAt, 'message carries expiresAt', m2.json.expiresAt);
const voice = await call('POST', '/chat/voice/upload-url', a.token, { durationMs: 4000, contentType: 'audio/mp4' });
ok(voice.status < 300, 'voice upload URL (17.E)', `mode=${voice.json.mode ?? (voice.json.uploadUrl ? 'url' : '?')}`);
const pool = new pg.Pool({ connectionString: DB });
await pool.query("UPDATE messages SET expires_at = now() - interval '1 second', purge_after = now() + interval '45 days' - interval '1 second' WHERE id = $1", [m2.json.id]);
const expired = await wa.waitFor('message:expired', 15000);
ok(!!expired, 'cleanup job hid expired message and emitted message:expired');
const list = await call('GET', `/chat/conversations/${cid}/messages`, b.token);
ok(!list.json.items.some((m) => m.id === m2.json.id), 'expired message no longer listed for users');
const row = (await pool.query('SELECT hidden_at, purge_after FROM messages WHERE id = $1', [m2.json.id])).rows[0];
ok(row.hidden_at && row.purge_after, 'server keeps row hidden until purge_after (45-day retention)');
const adminH = { 'x-admin-token': ADMIN, 'x-admin-user': a.id };
const audit = { conversationId: cid, reason: 'Smoke test of the audited admin path', caseRef: 'SMOKE-1' };
ok((await call('POST', '/admin/chat/read', null, audit, { 'x-admin-token': 'wrong', 'x-admin-user': a.id })).status === 404, 'admin read with wrong token -> 404 (admin path stays hidden)');
const ar = await call('POST', '/admin/chat/read', null, audit, adminH); ok(ar.status === 200 && ar.json.items.length >= 2, 'admin read (audited) sees hidden messages', `n=${ar.json.items?.length}`);
const hold = await call('POST', '/admin/chat/legal-hold', null, audit, adminH); ok(hold.json.held >= 2, 'legal hold set', JSON.stringify(hold.json));
const rel = await call('POST', '/admin/chat/legal-hold/release', null, audit, adminH); ok(rel.json.released >= 2, 'legal hold released');
const logs = (await pool.query('SELECT count(*)::int n FROM admin_access_log WHERE conversation_id = $1', [cid])).rows[0].n; ok(logs >= 3, 'admin_access_log rows', String(logs));
await call('PATCH', `/chat/conversations/${cid}`, a.token, { autoDeleteSeconds: null });

console.log('== calling');
const ice = await call('GET', '/calls/ice-servers', a.token); ok(ice.status === 200 && ice.json.iceServers?.length >= 1, 'ICE servers', ice.json.iceServers?.map((s) => [].concat(s.urls)[0]).join(','));
const c1 = await call('POST', '/calls', a.token, { calleeId: b.id, type: 'voice', conversationId: cid });
ok(c1.status === 201 || c1.status === 200, 'start voice call (18.A)', `status=${c1.json.call?.status ?? c1.json.status}`);
const callId = c1.json.call?.id ?? c1.json.id;
const inc = await wb.waitFor('call:incoming'); ok(!!inc, 'callee got call:incoming (20)');
wb.ws.send(JSON.stringify({ type: 'call:answer', callId, sdp: { type: 'answer', sdp: 'v=0 smoke' } }));
const ans = await wa.waitFor('call:answer', 5000); ok(!!ans, 'signalling relay call:answer reached caller');
const end = await call('POST', `/calls/${callId}/end`, a.token); ok(end.status < 300, 'end call');
const hist = await call('GET', '/calls', b.token); ok(hist.json.items?.some((x) => x.id === callId), 'call appears in callee history (21)');
const c2 = await call('POST', '/calls', a.token, { calleeId: b.id, type: 'video' }); const c2id = c2.json.call?.id ?? c2.json.id;
ok(c2.status < 300, 'start video call (19.A)', c2.status === 429 ? 'rate limited: 3 calls per pair per 10 min (restart the dev server between runs)' : '');
const rej = await call('POST', `/calls/${c2id}/reject`, b.token); ok(rej.status < 300, 'callee rejects video call (20.B)');
ok(!!(await wa.waitFor('call:state')), 'caller got call:state');
ok((await call('DELETE', `/calls/${c2id}`, b.token)).status < 300, 'delete one history entry (21.E)');
await call('POST', '/chat/blocks', b.token, { userId: a.id });
const blocked = await call('POST', '/calls', a.token, { calleeId: b.id, type: 'voice' }); ok(blocked.status === 403, 'blocked user cannot call', String(blocked.status));
const bm = await call('POST', `/chat/conversations/${cid}/messages`, a.token, { type: 'text', body: 'blocked?', clientMsgId: randomUUID() }); ok(bm.status === 403, 'blocked user cannot message', String(bm.status));
await call('DELETE', `/chat/blocks/${a.id}`, b.token);

console.log('== media / comments / share');
const up = await call('POST', '/media/upload-url', a.token, { contentType: 'video/mp4', kind: 'video' });
ok(up.status === 200, 'media upload target', `mode=${up.json.mode ?? ''}`);
if (up.json.mode === 'local' && up.json.uploadUrl) {
  const put = await fetch(up.json.uploadUrl.startsWith('http') ? up.json.uploadUrl : API + up.json.uploadUrl, { method: 'PUT', headers: { authorization: `Bearer ${a.token}`, 'content-type': 'video/mp4' }, body: Buffer.from('fake-video-bytes') });
  ok(put.status < 300, 'local dev upload PUT');
}
let postId = (await pool.query('SELECT id FROM posts WHERE author_id = $1 LIMIT 1', [a.id])).rows[0]?.id;
if (!postId) { const feed = await call('GET', '/feed?limit=1', a.token); postId = feed.json.items[0].post.id; }
const cm = await call('POST', `/posts/${postId}/comments`, b.token, { body: 'Lovely shot!' }); ok(cm.status === 201, 'add comment (optional module)');
const cl = await call('GET', `/posts/${postId}/comments`, a.token); ok(cl.json.items?.length >= 1, 'list comments');
const landing = await fetch(`${API}/p/${postId}`); const html = await landing.text(); ok(landing.status === 200 && html.includes('QICTOK'), 'share landing page /p/:id');

console.log('== notifications');
const nl = await call('GET', '/notifications', a.token); ok(nl.status === 200 && (nl.json.items ?? []).length >= 1, 'post author sees comment notification', `n=${nl.json.items?.length}`);
ok((await call('POST', '/notifications/devices', a.token, { token: 'fcm-smoke-test-token', platform: 'fcm' })).status < 300, 'register push device');
ok((await call('POST', '/notifications/read', a.token, {})).status < 300, 'mark notifications read');

pool.end(); wa.ws.close(); wb.ws.close();
console.log(failures ? `${failures} CHECK(S) FAILED` : 'ALL MODULE CHECKS PASSED');
process.exit(failures ? 1 : 0);
