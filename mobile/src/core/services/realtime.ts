import { config } from '../config';

export type RealtimeListener = (event: Record<string, any>) => void;

class RealtimeClient {
  private ws: WebSocket | null = null;
  private listeners = new Map<string, Set<RealtimeListener>>();
  private token: string | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private closedManually = false;

  connect(accessToken: string) {
    if (!accessToken) return;
    if (this.ws && this.token === accessToken && this.ws.readyState <= 1) return;
    this.token = accessToken;
    this.closedManually = false;
    this.open();
  }

  private open() {
    if (!this.token) return;
    try {
      const ws = new WebSocket(`${config.wsUrl}?token=${encodeURIComponent(this.token)}`);
      this.ws = ws;
      ws.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(String(evt.data));
          const type = String(parsed?.type ?? '');
          this.listeners.get(type)?.forEach((fn) => fn(parsed));
          this.listeners.get('*')?.forEach((fn) => fn(parsed));
        } catch {
          // ignore malformed payload
        }
      };
      ws.onclose = () => {
        this.ws = null;
        if (!this.closedManually) {
          this.reconnectTimer = setTimeout(() => this.open(), 3000);
        }
      };
    } catch {
      // ignore offline failure
    }
  }

  disconnect() {
    this.closedManually = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.ws?.close();
    this.ws = null;
  }

  send(event: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(event));
    }
  }

  on(type: string, cb: RealtimeListener): () => void {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(cb);
    return () => {
      this.listeners.get(type)?.delete(cb);
    };
  }
}

export const realtime = new RealtimeClient();
