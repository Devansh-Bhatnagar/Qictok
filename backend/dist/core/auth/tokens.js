"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sha256 = sha256;
exports.signAccessToken = signAccessToken;
exports.verifyAccessToken = verifyAccessToken;
exports.issueRefreshToken = issueRefreshToken;
exports.rotateRefreshToken = rotateRefreshToken;
exports.revokeRefreshToken = revokeRefreshToken;
const crypto_1 = __importDefault(require("crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../config");
const pool_1 = require("../db/pool");
function sha256(value) {
    return crypto_1.default.createHash('sha256').update(value).digest('hex');
}
function signAccessToken(claims) {
    return jsonwebtoken_1.default.sign(claims, config_1.config.jwt.accessSecret, {
        expiresIn: config_1.config.jwt.accessTtl,
        issuer: 'qictok',
    });
}
function verifyAccessToken(token) {
    const decoded = jsonwebtoken_1.default.verify(token, config_1.config.jwt.accessSecret, { issuer: 'qictok' });
    if (typeof decoded === 'string' || !decoded.sub)
        throw new Error('Invalid token payload');
    return { sub: String(decoded.sub), handle: decoded.handle };
}
/** Refresh tokens are opaque random strings; only their SHA-256 hash is stored. */
async function issueRefreshToken(userId) {
    const token = crypto_1.default.randomBytes(48).toString('base64url');
    const expires = new Date(Date.now() + config_1.config.jwt.refreshTtlDays * 86_400_000);
    await (0, pool_1.query)('INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)', [
        userId,
        sha256(token),
        expires,
    ]);
    return token;
}
/** Rotates a refresh token: the old one is revoked and a new one is issued. */
async function rotateRefreshToken(token) {
    const row = await (0, pool_1.queryOne)(`UPDATE refresh_tokens SET revoked_at = now()
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()
     RETURNING id, user_id`, [sha256(token)]);
    if (!row)
        return null;
    return { userId: row.user_id, refreshToken: await issueRefreshToken(row.user_id) };
}
async function revokeRefreshToken(token) {
    await (0, pool_1.query)('UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL', [
        sha256(token),
    ]);
}
//# sourceMappingURL=tokens.js.map