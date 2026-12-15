import crypto from 'node:crypto';
import { config } from '../../core/config';

export interface IceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

/**
 * Generates ephemeral coturn static-auth-secret HMAC-SHA1 credentials
 * paired with public STUN fallback servers.
 */
export function buildIceServers(
  userId: string,
  nowSec = Math.floor(Date.now() / 1000),
): IceServer[] {
  const servers: IceServer[] = config.calls.stunUrls.map((url) => ({ urls: url }));

  if (config.calls.turnUrls.length > 0 && config.calls.turnSecret) {
    const expiry = nowSec + config.calls.turnTtlSeconds;
    const username = `${expiry}:${userId}`;
    const credential = crypto
      .createHmac('sha1', config.calls.turnSecret)
      .update(username)
      .digest('base64');
    servers.push({
      urls: config.calls.turnUrls,
      username,
      credential,
    });
  }

  return servers;
}
