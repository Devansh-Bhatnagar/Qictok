import { config } from '../../core/config';
import { query } from '../../core/db/pool';

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

/**
 * Native FCM/APNs push dispatcher (zero Expo dependencies).
 * In development (PUSH_PROVIDER=log), logs outgoing push envelopes.
 */
export async function pushToUser(userId: string, payload: PushPayload): Promise<void> {
  const devices = await query<{ token: string; platform: string }>(
    'SELECT token, platform FROM device_tokens WHERE user_id = $1',
    [userId],
  );
  if (devices.length === 0) return;

  if (config.push.provider === 'fcm' && config.push.fcmServerKey) {
    for (const d of devices) {
      await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          authorization: `key=${config.push.fcmServerKey}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          to: d.token,
          notification: { title: payload.title, body: payload.body },
          data: payload.data ?? {},
          priority: 'high',
        }),
      }).catch((err) => console.warn('[push fcm] failed:', (err as Error).message));
    }
    return;
  }

  console.log(
    `[push ${config.push.provider}] user=${userId} devices=${devices.length} title="${payload.title}"`,
  );
}
