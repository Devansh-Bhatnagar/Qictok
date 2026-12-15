import { config } from '../config';
import { ApiError } from './errors';
import { clearSession, getSession, saveSession, type StoredSession } from '../state/sessionStore';

let refreshPromise: Promise<string | null> | null = null;
let onUnauthorizedCb: (() => void) | null = null;

export function setOnUnauthorized(cb: () => void) {
  onUnauthorizedCb = cb;
}

async function tryRefresh(session: StoredSession): Promise<string | null> {
  if (!session.refreshToken) return null;
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${config.apiUrl}/auth/refresh`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ refreshToken: session.refreshToken }),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { accessToken?: string; refreshToken?: string };
        const nextAccess = data.accessToken ?? session.accessToken;
        const nextRefresh = data.refreshToken ?? session.refreshToken;
        await saveSession({ ...session, accessToken: nextAccess, refreshToken: nextRefresh });
        return nextAccess;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiRequest<T = any>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
    auth?: boolean;
  } = {},
): Promise<T> {
  const { method = 'GET', body, headers = {}, auth = true } = options;
  const session = auth ? await getSession() : null;
  const token = session?.accessToken;

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const reqHeaders: Record<string, string> = {
    ...(isFormData ? {} : { 'content-type': 'application/json' }),
    ...(token ? { authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  const url = path.startsWith('http') ? path : `${config.apiUrl}${path}`;
  let res = await fetch(url, {
    method,
    headers: reqHeaders,
    body: body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
  });

  if (res.status === 401 && auth && session) {
    const newAccess = await tryRefresh(session);
    if (newAccess) {
      res = await fetch(url, {
        method,
        headers: { ...reqHeaders, authorization: `Bearer ${newAccess}` },
        body:
          body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
      });
    } else {
      await clearSession();
      onUnauthorizedCb?.();
    }
  }

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { message: text };
  }

  if (!res.ok) {
    throw new ApiError(res.status, json?.error ?? `http_${res.status}`, json?.message);
  }
  return json as T;
}

export const api = {
  get: <T = any>(path: string) => apiRequest<T>(path, { method: 'GET' }),
  post: <T = any>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'POST', body }),
  put: <T = any>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PUT', body }),
  patch: <T = any>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PATCH', body }),
  del: <T = any>(path: string) => apiRequest<T>(path, { method: 'DELETE' }),
};
