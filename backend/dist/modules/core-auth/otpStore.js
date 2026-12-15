"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMemoryOtpStore = createMemoryOtpStore;
exports.createPgOtpStore = createPgOtpStore;
exports.createOtpStore = createOtpStore;
const config_1 = require("../../core/config");
const tokens_1 = require("../../core/auth/tokens");
const pool_1 = require("../../core/db/pool");
function createMemoryOtpStore() {
    const records = [];
    return {
        async create(phone, code, ttlSeconds) {
            const now = Date.now();
            records.push({
                phone,
                codeHash: (0, tokens_1.sha256)(code),
                attempts: 0,
                expiresAt: now + ttlSeconds * 1000,
                consumed: false,
                createdAt: now,
            });
        },
        async verify(phone, code, maxAttempts) {
            const now = Date.now();
            for (let i = records.length - 1; i >= 0; i--) {
                const rec = records[i];
                if (rec.phone === phone && !rec.consumed && rec.expiresAt > now) {
                    if (rec.attempts >= maxAttempts)
                        return false;
                    if (rec.codeHash === (0, tokens_1.sha256)(code)) {
                        rec.consumed = true;
                        return true;
                    }
                    rec.attempts += 1;
                    return false;
                }
            }
            return false;
        },
        async lastRequestedAt(phone) {
            for (let i = records.length - 1; i >= 0; i--) {
                if (records[i].phone === phone)
                    return records[i].createdAt;
            }
            return null;
        },
        async countPhoneLastHour(phone) {
            const cutoff = Date.now() - 3600_000;
            return records.filter((r) => r.phone === phone && r.createdAt >= cutoff).length;
        },
    };
}
function createPgOtpStore() {
    return {
        async create(phone, code, ttlSeconds) {
            await (0, pool_1.query)(`INSERT INTO otp_requests (phone, code_hash, expires_at)
         VALUES ($1, $2, now() + ($3 || ' seconds')::interval)`, [phone, (0, tokens_1.sha256)(code), ttlSeconds]);
        },
        async verify(phone, code, maxAttempts) {
            const row = await (0, pool_1.queryOne)(`SELECT id, code_hash, attempts FROM otp_requests
         WHERE phone = $1 AND consumed_at IS NULL AND expires_at > now()
         ORDER BY created_at DESC LIMIT 1`, [phone]);
            if (!row || row.attempts >= maxAttempts)
                return false;
            if (row.code_hash !== (0, tokens_1.sha256)(code)) {
                await (0, pool_1.query)('UPDATE otp_requests SET attempts = attempts + 1 WHERE id = $1', [row.id]);
                return false;
            }
            await (0, pool_1.query)('UPDATE otp_requests SET consumed_at = now() WHERE id = $1', [row.id]);
            return true;
        },
        async lastRequestedAt(phone) {
            const row = await (0, pool_1.queryOne)(`SELECT (EXTRACT(EPOCH FROM created_at) * 1000)::bigint AS ms
         FROM otp_requests WHERE phone = $1 ORDER BY created_at DESC LIMIT 1`, [phone]);
            return row ? Number(row.ms) : null;
        },
        async countPhoneLastHour(phone) {
            const row = await (0, pool_1.queryOne)(`SELECT count(*)::int AS n FROM otp_requests
         WHERE phone = $1 AND created_at > now() - interval '1 hour'`, [phone]);
            return row?.n ?? 0;
        },
    };
}
function createOtpStore() {
    return config_1.config.otp.store === 'memory' ? createMemoryOtpStore() : createPgOtpStore();
}
//# sourceMappingURL=otpStore.js.map