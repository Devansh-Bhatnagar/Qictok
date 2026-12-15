"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pushToUser = pushToUser;
const config_1 = require("../../core/config");
const pool_1 = require("../../core/db/pool");
/**
 * Native FCM/APNs push dispatcher (zero Expo dependencies).
 * In development (PUSH_PROVIDER=log), logs outgoing push envelopes.
 */
async function pushToUser(userId, payload) {
    const devices = await (0, pool_1.query)('SELECT token, platform FROM device_tokens WHERE user_id = $1', [userId]);
    if (devices.length === 0)
        return;
    if (config_1.config.push.provider === 'fcm' && config_1.config.push.fcmServerKey) {
        for (const d of devices) {
            await fetch('https://fcm.googleapis.com/fcm/send', {
                method: 'POST',
                headers: {
                    authorization: `key=${config_1.config.push.fcmServerKey}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({
                    to: d.token,
                    notification: { title: payload.title, body: payload.body },
                    data: payload.data ?? {},
                    priority: 'high',
                }),
            }).catch((err) => console.warn('[push fcm] failed:', err.message));
        }
        return;
    }
    console.log(`[push ${config_1.config.push.provider}] user=${userId} devices=${devices.length} title="${payload.title}"`);
}
//# sourceMappingURL=push.js.map