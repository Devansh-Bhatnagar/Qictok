"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onClientMessage = onClientMessage;
exports.isOnline = isOnline;
exports.emitToUser = emitToUser;
exports.emitToUsers = emitToUsers;
exports.connectedUserCount = connectedUserCount;
exports.attachRealtime = attachRealtime;
const ws_1 = require("ws");
const tokens_1 = require("../auth/tokens");
const sockets = new Map();
const handlers = new Map();
/** Register a handler for one client event type. Several modules may listen to the same type. */
function onClientMessage(type, handler) {
    handlers.set(type, [...(handlers.get(type) ?? []), handler]);
}
function isOnline(userId) {
    return (sockets.get(userId)?.size ?? 0) > 0;
}
function emitToUser(userId, event) {
    const set = sockets.get(userId);
    if (!set)
        return;
    const payload = JSON.stringify(event);
    for (const ws of set)
        if (ws.readyState === ws_1.WebSocket.OPEN)
            ws.send(payload);
}
function emitToUsers(userIds, event) {
    for (const id of userIds)
        emitToUser(id, event);
}
function connectedUserCount() {
    return sockets.size;
}
function attachRealtime(server) {
    const wss = new ws_1.WebSocketServer({ server, path: '/ws' });
    wss.on('connection', (ws, req) => {
        const url = new URL(req.url ?? '/ws', 'http://localhost');
        let uid;
        try {
            uid = (0, tokens_1.verifyAccessToken)(url.searchParams.get('token') ?? '').sub;
        }
        catch {
            ws.close(4401, 'unauthorized');
            return;
        }
        if (!sockets.has(uid))
            sockets.set(uid, new Set());
        sockets.get(uid).add(ws);
        ws.send(JSON.stringify({ type: 'hello', userId: uid }));
        ws.on('message', async (raw) => {
            let msg;
            try {
                msg = JSON.parse(raw.toString());
            }
            catch {
                ws.send(JSON.stringify({ type: 'error', error: 'invalid_json' }));
                return;
            }
            if (msg?.type === 'ping') {
                ws.send(JSON.stringify({ type: 'pong', at: new Date().toISOString() }));
                return;
            }
            const list = handlers.get(String(msg?.type)) ?? [];
            if (!list.length) {
                ws.send(JSON.stringify({ type: 'error', error: 'unknown_event', event: msg?.type }));
                return;
            }
            try {
                for (const h of list)
                    await h(uid, msg);
            }
            catch (err) {
                ws.send(JSON.stringify({ type: 'error', error: err.message }));
            }
        });
        ws.on('close', () => {
            const set = sockets.get(uid);
            set?.delete(ws);
            if (set && set.size === 0)
                sockets.delete(uid);
        });
    });
    return wss;
}
//# sourceMappingURL=hub.js.map