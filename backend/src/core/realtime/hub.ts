import { IncomingMessage, Server } from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { verifyAccessToken } from '../auth/tokens';

/**
 * Realtime hub (plain `ws`). Clients connect to ws://host/ws?token=<accessToken>.
 */
export type ClientHandler = (userId: string, msg: any) => Promise<void> | void;

const sockets = new Map<string, Set<WebSocket>>();
const handlers = new Map<string, ClientHandler[]>();

/** Register a handler for one client event type. Several modules may listen to the same type. */
export function onClientMessage(type: string, handler: ClientHandler): void {
  handlers.set(type, [...(handlers.get(type) ?? []), handler]);
}

export function isOnline(userId: string): boolean {
  return (sockets.get(userId)?.size ?? 0) > 0;
}

export function emitToUser(userId: string, event: Record<string, unknown>): void {
  const set = sockets.get(userId);
  if (!set) return;
  const payload = JSON.stringify(event);
  for (const ws of set) if (ws.readyState === WebSocket.OPEN) ws.send(payload);
}

export function emitToUsers(userIds: string[], event: Record<string, unknown>): void {
  for (const id of userIds) emitToUser(id, event);
}

export function connectedUserCount(): number {
  return sockets.size;
}

export function attachRealtime(server: Server): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url ?? '/ws', 'http://localhost');
    let uid: string;
    try {
      uid = verifyAccessToken(url.searchParams.get('token') ?? '').sub;
    } catch {
      ws.close(4401, 'unauthorized');
      return;
    }
    if (!sockets.has(uid)) sockets.set(uid, new Set());
    sockets.get(uid)!.add(ws);
    ws.send(JSON.stringify({ type: 'hello', userId: uid }));

    ws.on('message', async (raw) => {
      let msg: any;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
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
        for (const h of list) await h(uid, msg);
      } catch (err) {
        ws.send(JSON.stringify({ type: 'error', error: (err as Error).message }));
      }
    });
    ws.on('close', () => {
      const set = sockets.get(uid);
      set?.delete(ws);
      if (set && set.size === 0) sockets.delete(uid);
    });
  });
  return wss;
}
