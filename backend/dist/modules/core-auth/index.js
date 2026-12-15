"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.coreAuthModule = void 0;
const node_crypto_1 = __importDefault(require("node:crypto"));
const express_1 = require("express");
const zod_1 = require("zod");
const config_1 = require("../../core/config");
const tokens_1 = require("../../core/auth/tokens");
const pool_1 = require("../../core/db/pool");
const auth_1 = require("../../core/middleware/auth");
const errors_1 = require("../../core/middleware/errors");
const otpStore_1 = require("./otpStore");
const sms_1 = require("./sms");
const phoneSchema = zod_1.z.string().trim().regex(/^\+?[1-9]\d{7,14}$/, 'Invalid E.164 phone number');
const requestSchema = zod_1.z.object({ phone: phoneSchema });
const verifySchema = zod_1.z.object({
    phone: phoneSchema,
    code: zod_1.z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});
const refreshSchema = zod_1.z.object({ refreshToken: zod_1.z.string().min(10) });
const patchProfileSchema = zod_1.z.object({
    handle: zod_1.z.string().trim().min(2).max(24).regex(/^[a-z0-9._]+$/i).optional(),
    displayName: zod_1.z.string().trim().min(1).max(60).optional(),
    bio: zod_1.z.string().max(240).optional(),
    avatarUrl: zod_1.z.string().url().max(500).nullable().optional(),
    birthYear: zod_1.z.number().int().min(1900).max(new Date().getFullYear()).optional(),
});
const ipRequestTimestamps = new Map();
function checkIpLimit(ip) {
    const now = Date.now();
    const cutoff = now - 3600_000;
    const recent = (ipRequestTimestamps.get(ip) ?? []).filter((t) => t >= cutoff);
    if (recent.length >= config_1.config.otp.perIpPerHour) {
        ipRequestTimestamps.set(ip, recent);
        return false;
    }
    recent.push(now);
    ipRequestTimestamps.set(ip, recent);
    return true;
}
function generateOtpCode() {
    if (config_1.config.otp.mockCode && /^\d{6}$/.test(config_1.config.otp.mockCode)) {
        return config_1.config.otp.mockCode;
    }
    return String(node_crypto_1.default.randomInt(100000, 999999));
}
exports.coreAuthModule = {
    id: 'core-auth',
    version: '1.0.0',
    dependsOn: ['core'],
    migrationsDir: `${__dirname}/migrations`,
    register(app) {
        const r = (0, express_1.Router)();
        const store = (0, otpStore_1.createOtpStore)();
        const sms = (0, sms_1.createSmsSender)();
        r.post('/auth/otp/request', async (req, res, next) => {
            try {
                const { phone } = (0, errors_1.parse)(requestSchema, req.body);
                const last = await store.lastRequestedAt(phone);
                if (last && config_1.config.otp.resendSeconds > 0) {
                    const elapsed = (Date.now() - last) / 1000;
                    if (elapsed < config_1.config.otp.resendSeconds) {
                        throw new errors_1.HttpError(429, 'otp_cooldown', 'Wait before requesting another OTP.');
                    }
                }
                const hourly = await store.countPhoneLastHour(phone);
                if (hourly >= config_1.config.otp.perPhonePerHour) {
                    throw new errors_1.HttpError(429, 'otp_rate_limit', 'Too many OTP requests for this phone.');
                }
                if (!checkIpLimit(req.ip ?? 'unknown')) {
                    throw new errors_1.HttpError(429, 'otp_ip_rate_limit', 'Too many OTP requests from this network.');
                }
                const code = generateOtpCode();
                await store.create(phone, code, config_1.config.otp.ttlSeconds);
                await sms.sendOtp(phone, code);
                res.json({
                    ok: true,
                    provider: sms.provider,
                    expiresInSeconds: config_1.config.otp.ttlSeconds,
                    resendInSeconds: config_1.config.otp.resendSeconds,
                    ...(config_1.config.env !== 'production' && sms.provider === 'console' ? { devCode: code } : {}),
                });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/auth/otp/verify', async (req, res, next) => {
            try {
                const { phone, code } = (0, errors_1.parse)(verifySchema, req.body);
                const ok = await store.verify(phone, code, config_1.config.otp.maxAttempts);
                if (!ok)
                    throw new errors_1.HttpError(401, 'invalid_otp', 'Invalid or expired OTP code.');
                const result = await (0, pool_1.withTransaction)(async (client) => {
                    const existing = await client.query('SELECT id FROM users WHERE phone = $1', [phone]);
                    let uid;
                    let isNewUser = false;
                    if (existing.rows[0]) {
                        uid = existing.rows[0].id;
                        await client.query('UPDATE users SET last_login_at = now() WHERE id = $1', [uid]);
                    }
                    else {
                        isNewUser = true;
                        const created = await client.query('INSERT INTO users (phone, last_login_at) VALUES ($1, now()) RETURNING id', [phone]);
                        uid = created.rows[0].id;
                        const suffix = uid.slice(0, 6);
                        await client.query(`INSERT INTO profiles (user_id, handle, display_name, bio, onboarded)
               VALUES ($1, $2, $3, $4, false)`, [uid, `qic_${suffix}`, 'QICTOK User', 'New to QICTOK']);
                    }
                    const profileRes = await client.query('SELECT * FROM profiles WHERE user_id = $1', [uid]);
                    return { uid, isNewUser, profile: profileRes.rows[0] };
                });
                const accessToken = (0, tokens_1.signAccessToken)({ sub: result.uid, handle: result.profile.handle });
                const refreshToken = await (0, tokens_1.issueRefreshToken)(result.uid);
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
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/auth/refresh', async (req, res, next) => {
            try {
                const { refreshToken } = (0, errors_1.parse)(refreshSchema, req.body);
                const rotated = await (0, tokens_1.rotateRefreshToken)(refreshToken);
                if (!rotated)
                    throw new errors_1.HttpError(401, 'invalid_refresh_token');
                const accessToken = (0, tokens_1.signAccessToken)({ sub: rotated.userId });
                res.json({ accessToken, refreshToken: rotated.refreshToken });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/auth/logout', async (req, res, next) => {
            try {
                const { refreshToken } = (0, errors_1.parse)(refreshSchema, req.body);
                await (0, tokens_1.revokeRefreshToken)(refreshToken);
                res.json({ ok: true });
            }
            catch (e) {
                next(e);
            }
        });
        r.get('/me', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const user = await (0, pool_1.queryOne)(`SELECT u.id, u.phone, u.email, u.created_at, p.handle, p.display_name, p.avatar_url, p.bio,
                  p.followers_count, p.following_count, p.onboarded, p.birth_year
           FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = $1`, [uid]);
                if (!user)
                    throw new errors_1.HttpError(404, 'user_not_found');
                const interests = await (0, pool_1.query)('SELECT tag, weight FROM interests WHERE user_id = $1 ORDER BY weight DESC', [uid]);
                const consents = await (0, pool_1.query)('SELECT kind, granted FROM consents WHERE user_id = $1', [uid]);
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
            }
            catch (e) {
                next(e);
            }
        });
        r.patch('/me/profile', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const body = (0, errors_1.parse)(patchProfileSchema, req.body);
                const updated = await (0, pool_1.queryOne)(`UPDATE profiles SET
             handle = COALESCE($2, handle),
             display_name = COALESCE($3, display_name),
             bio = COALESCE($4, bio),
             avatar_url = CASE WHEN $5::text IS NOT NULL THEN $5 ELSE avatar_url END,
             birth_year = COALESCE($6, birth_year),
             updated_at = now()
           WHERE user_id = $1
           RETURNING user_id AS id, handle, display_name AS "displayName", avatar_url AS "avatarUrl", bio, onboarded, birth_year AS "birthYear"`, [
                    uid,
                    body.handle ?? null,
                    body.displayName ?? null,
                    body.bio ?? null,
                    body.avatarUrl ?? null,
                    body.birthYear ?? null,
                ]);
                res.json({ user: updated });
            }
            catch (e) {
                next(e);
            }
        });
        r.get('/me/export', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const [profile, interests, consents, posts, reactions, follows, notifications] = await Promise.all([
                    (0, pool_1.queryOne)('SELECT * FROM profiles WHERE user_id = $1', [uid]),
                    (0, pool_1.query)('SELECT tag, weight, updated_at FROM interests WHERE user_id = $1', [uid]),
                    (0, pool_1.query)('SELECT kind, granted, updated_at FROM consents WHERE user_id = $1', [uid]),
                    (0, pool_1.query)('SELECT id, kind, caption, tags, created_at FROM posts WHERE author_id = $1', [uid]),
                    (0, pool_1.query)('SELECT id, post_id, type, source, input_method, created_at FROM reactions WHERE user_id = $1', [uid]),
                    (0, pool_1.query)('SELECT followee_id, created_at FROM follows WHERE follower_id = $1', [uid]),
                    (0, pool_1.query)('SELECT id, kind, title, body, created_at FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100', [uid]).catch(() => []),
                ]);
                res.json({
                    exportedAt: new Date().toISOString(),
                    privacyNote: 'Raw camera frames, gaze coordinates, and heart-rate samples are processed on device and never stored.',
                    data: { profile, interests, consents, posts, reactions, follows, notifications },
                });
            }
            catch (e) {
                next(e);
            }
        });
        r.delete('/me', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                await (0, pool_1.query)('DELETE FROM users WHERE id = $1', [uid]);
                res.json({ ok: true, deleted: uid });
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map