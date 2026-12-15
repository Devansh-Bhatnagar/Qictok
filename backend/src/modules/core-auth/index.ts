import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../../core/config';
import {
  issueRefreshToken,
  revokeRefreshToken,
  rotateRefreshToken,
  signAccessToken,
} from '../../core/auth/tokens';
import { query, queryOne, withTransaction } from '../../core/db/pool';
import { requireAuth, userId } from '../../core/middleware/auth';
import { HttpError, parse } from '../../core/middleware/errors';
import type { BackendModule } from '../../core/modules/types';
import { createOtpStore } from './otpStore';
import { createSmsSender } from './sms';

const phoneSchema = z.string().trim().regex(/^\+?[1-9]\d{7,14}$/, 'Invalid E.164 phone number');
const requestSchema = z.object({ phone: phoneSchema });
const verifySchema = z.object({
  phone: phoneSchema,
  code: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});
const refreshSchema = z.object({ refreshToken: z.string().min(10) });
const patchProfileSchema = z.object({
  handle: z.string().trim().min(2).max(24).regex(/^[a-z0-9._]+$/i).optional(),
  displayName: z.string().trim().min(1).max(60).optional(),
  bio: z.string().max(240).optional(),
  avatarUrl: z.string().url().max(500).nullable().optional(),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()).optional(),
});

const ipRequestTimestamps = new Map<string, number[]>();

function checkIpLimit(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - 3600_000;
  const recent = (ipRequestTimestamps.get(ip) ?? []).filter((t) => t >= cutoff);
  if (recent.length >= config.otp.perIpPerHour) {
    ipRequestTimestamps.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipRequestTimestamps.set(ip, recent);
  return true;
}

function generateOtpCode(): string {
  if (config.otp.mockCode && /^\d{6}$/.test(config.otp.mockCode)) {
    return config.otp.mockCode;
  }
  return String(crypto.randomInt(100000, 999999));
}

export const coreAuthModule: BackendModule = {
  id: 'core-auth',
  version: '1.0.0',
  dependsOn: ['core'],
  migrationsDir: `${__dirname}/migrations`,
  register(app) {
    const r = Router();
    const store = createOtpStore();
    const sms = createSmsSender();

    r.post('/auth/otp/request', async (req, res, next) => {
      try {
        const { phone } = parse(requestSchema, req.body);
        const last = await store.lastRequestedAt(phone);
        if (last && config.otp.resendSeconds > 0) {
          const elapsed = (Date.now() - last) / 1000;
          if (elapsed < config.otp.resendSeconds) {
            throw new HttpError(429, 'otp_cooldown', 'Wait before requesting another OTP.');
          }
        }
        const hourly = await store.countPhoneLastHour(phone);
        if (hourly >= config.otp.perPhonePerHour) {
          throw new HttpError(429, 'otp_rate_limit', 'Too many OTP requests for this phone.');
        }
        if (!checkIpLimit(req.ip ?? 'unknown')) {
          throw new HttpError(429, 'otp_ip_rate_limit', 'Too many OTP requests from this network.');
        }

        const code = generateOtpCode();
        await store.create(phone, code, config.otp.ttlSeconds);
        await sms.sendOtp(phone, code);

        res.json({
          ok: true,
          provider: sms.provider,
          expiresInSeconds: config.otp.ttlSeconds,
          resendInSeconds: config.otp.resendSeconds,
          ...(config.env !== 'production' && sms.provider === 'console' ? { devCode: code } : {}),
        });
      } catch (e) {
        next(e);
      }
    });

    r.post('/auth/otp/verify', async (req, res, next) => {
      try {
        const { phone, code } = parse(verifySchema, req.body);
        const ok = await store.verify(phone, code, config.otp.maxAttempts);
        if (!ok) throw new HttpError(401, 'invalid_otp', 'Invalid or expired OTP code.');

        const result = await withTransaction(async (client) => {
          const existing = await client.query<{ id: string }>(
            'SELECT id FROM users WHERE phone = $1',
            [phone],
          );
          let uid: string;
          let isNewUser = false;
          if (existing.rows[0]) {
            uid = existing.rows[0].id;
            await client.query('UPDATE users SET last_login_at = now() WHERE id = $1', [uid]);
          } else {
            isNewUser = true;
            const created = await client.query<{ id: string }>(
              'INSERT INTO users (phone, last_login_at) VALUES ($1, now()) RETURNING id',
              [phone],
            );
            uid = created.rows[0].id;
            const suffix = uid.slice(0, 6);
            await client.query(
              `INSERT INTO profiles (user_id, handle, display_name, bio, onboarded)
               VALUES ($1, $2, $3, $4, false)`,
              [uid, `qic_${suffix}`, 'QICTOK User', 'New to QICTOK'],
            );
          }
          const profileRes = await client.query<{
            user_id: string;
            handle: string;
            display_name: string;
            avatar_url: string | null;
            bio: string | null;
            onboarded: boolean;
            followers_count: number;
            following_count: number;
          }>('SELECT * FROM profiles WHERE user_id = $1', [uid]);
          return { uid, isNewUser, profile: profileRes.rows[0] };
        });

        const accessToken = signAccessToken({ sub: result.uid, handle: result.profile.handle });
        const refreshToken = await issueRefreshToken(result.uid);
        res.json({
          accessToken,
          refreshToken,
          isNewUser: result.isNewUser,
          user: {
            id: result.uid,
            phone,
            handle: result.profile.handle,
            displayName: result.profile.display_name,
            avatarUrl: result.profile.avatar_url,
            bio: result.profile.bio,
            onboarded: result.profile.onboarded,
          },
        });
      } catch (e) {
        next(e);
      }
    });

    r.post('/auth/refresh', async (req, res, next) => {
      try {
        const { refreshToken } = parse(refreshSchema, req.body);
        const rotated = await rotateRefreshToken(refreshToken);
        if (!rotated) throw new HttpError(401, 'invalid_refresh_token');
        const accessToken = signAccessToken({ sub: rotated.userId });
        res.json({ accessToken, refreshToken: rotated.refreshToken });
      } catch (e) {
        next(e);
      }
    });

    r.post('/auth/logout', async (req, res, next) => {
      try {
        const { refreshToken } = parse(refreshSchema, req.body);
        await revokeRefreshToken(refreshToken);
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    });

    r.get('/me', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const user = await queryOne<any>(
          `SELECT u.id, u.phone, u.email, u.created_at, p.handle, p.display_name, p.avatar_url, p.bio,
                  p.followers_count, p.following_count, p.onboarded, p.birth_year
           FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = $1`,
          [uid],
        );
        if (!user) throw new HttpError(404, 'user_not_found');
        const interests = await query<{ tag: string; weight: number }>(
          'SELECT tag, weight FROM interests WHERE user_id = $1 ORDER BY weight DESC',
          [uid],
        );
        const consents = await query<{ kind: string; granted: boolean }>(
          'SELECT kind, granted FROM consents WHERE user_id = $1',
          [uid],
        );
        res.json({
          user: {
            id: user.id,
            phone: user.phone,
            email: user.email,
            handle: user.handle,
            displayName: user.display_name,
            avatarUrl: user.avatar_url,
            bio: user.bio,
            followersCount: user.followers_count,
            followingCount: user.following_count,
            onboarded: user.onboarded,
            birthYear: user.birth_year,
          },
          interests: interests.map((x) => x.tag),
          consents: Object.fromEntries(consents.map((c) => [c.kind, c.granted])),
        });
      } catch (e) {
        next(e);
      }
    });

    r.patch('/me/profile', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const body = parse(patchProfileSchema, req.body);
        const updated = await queryOne<any>(
          `UPDATE profiles SET
             handle = COALESCE($2, handle),
             display_name = COALESCE($3, display_name),
             bio = COALESCE($4, bio),
             avatar_url = CASE WHEN $5::text IS NOT NULL THEN $5 ELSE avatar_url END,
             birth_year = COALESCE($6, birth_year),
             updated_at = now()
           WHERE user_id = $1
           RETURNING user_id AS id, handle, display_name AS "displayName", avatar_url AS "avatarUrl", bio, onboarded, birth_year AS "birthYear"`,
          [
            uid,
            body.handle ?? null,
            body.displayName ?? null,
            body.bio ?? null,
            body.avatarUrl ?? null,
            body.birthYear ?? null,
          ],
        );
        res.json({ user: updated });
      } catch (e) {
        next(e);
      }
    });

    r.get('/me/export', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const [profile, interests, consents, posts, reactions, follows, notifications] =
          await Promise.all([
            queryOne('SELECT * FROM profiles WHERE user_id = $1', [uid]),
            query('SELECT tag, weight, updated_at FROM interests WHERE user_id = $1', [uid]),
            query('SELECT kind, granted, updated_at FROM consents WHERE user_id = $1', [uid]),
            query('SELECT id, kind, caption, tags, created_at FROM posts WHERE author_id = $1', [uid]),
            query('SELECT id, post_id, type, source, input_method, created_at FROM reactions WHERE user_id = $1', [uid]),
            query('SELECT followee_id, created_at FROM follows WHERE follower_id = $1', [uid]),
            query('SELECT id, kind, title, body, created_at FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100', [uid]).catch(() => []),
          ]);
        res.json({
          exportedAt: new Date().toISOString(),
          privacyNote: 'Raw camera frames, gaze coordinates, and heart-rate samples are processed on device and never stored.',
          data: { profile, interests, consents, posts, reactions, follows, notifications },
        });
      } catch (e) {
        next(e);
      }
    });

    r.delete('/me', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        await query('DELETE FROM users WHERE id = $1', [uid]);
        res.json({ ok: true, deleted: uid });
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
