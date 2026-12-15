import crypto from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '../config';
import { query, queryOne } from '../db/pool';

export interface AccessClaims {
  sub: string; // user id
  handle?: string;
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function signAccessToken(claims: AccessClaims): string {
  return jwt.sign(claims, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessTtl as SignOptions['expiresIn'],
    issuer: 'qictok',
  });
}

export function verifyAccessToken(token: string): AccessClaims {
  const decoded = jwt.verify(token, config.jwt.accessSecret, { issuer: 'qictok' });
  if (typeof decoded === 'string' || !decoded.sub) throw new Error('Invalid token payload');
  return { sub: String(decoded.sub), handle: (decoded as any).handle };
}

/** Refresh tokens are opaque random strings; only their SHA-256 hash is stored. */
export async function issueRefreshToken(userId: string): Promise<string> {
  const token = crypto.randomBytes(48).toString('base64url');
  const expires = new Date(Date.now() + config.jwt.refreshTtlDays * 86_400_000);
  await query('INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)', [
    userId,
    sha256(token),
    expires,
  ]);
  return token;
}

/** Rotates a refresh token: the old one is revoked and a new one is issued. */
export async function rotateRefreshToken(token: string): Promise<{ userId: string; refreshToken: string } | null> {
  const row = await queryOne<{ id: string; user_id: string }>(
    `UPDATE refresh_tokens SET revoked_at = now()
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()
     RETURNING id, user_id`,
    [sha256(token)],
  );
  if (!row) return null;
  return { userId: row.user_id, refreshToken: await issueRefreshToken(row.user_id) };
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await query('UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL', [
    sha256(token),
  ]);
}
