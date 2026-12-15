import { config } from '../../core/config';
import { sha256 } from '../../core/auth/tokens';
import { query, queryOne } from '../../core/db/pool';

export interface OtpStore {
  create(phone: string, code: string, ttlSeconds: number): Promise<void>;
  verify(phone: string, code: string, maxAttempts: number): Promise<boolean>;
  lastRequestedAt(phone: string): Promise<number | null>;
  countPhoneLastHour(phone: string): Promise<number>;
}

interface MemRecord {
  phone: string;
  codeHash: string;
  attempts: number;
  expiresAt: number;
  consumed: boolean;
  createdAt: number;
}

export function createMemoryOtpStore(): OtpStore {
  const records: MemRecord[] = [];
  return {
    async create(phone, code, ttlSeconds) {
      const now = Date.now();
      records.push({
        phone,
        codeHash: sha256(code),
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
          if (rec.attempts >= maxAttempts) return false;
          if (rec.codeHash === sha256(code)) {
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
        if (records[i].phone === phone) return records[i].createdAt;
      }
      return null;
    },
    async countPhoneLastHour(phone) {
      const cutoff = Date.now() - 3600_000;
      return records.filter((r) => r.phone === phone && r.createdAt >= cutoff).length;
    },
  };
}

export function createPgOtpStore(): OtpStore {
  return {
    async create(phone, code, ttlSeconds) {
      await query(
        `INSERT INTO otp_requests (phone, code_hash, expires_at)
         VALUES ($1, $2, now() + ($3 || ' seconds')::interval)`,
        [phone, sha256(code), ttlSeconds],
      );
    },
    async verify(phone, code, maxAttempts) {
      const row = await queryOne<{
        id: string;
        code_hash: string;
        attempts: number;
      }>(
        `SELECT id, code_hash, attempts FROM otp_requests
         WHERE phone = $1 AND consumed_at IS NULL AND expires_at > now()
         ORDER BY created_at DESC LIMIT 1`,
        [phone],
      );
      if (!row || row.attempts >= maxAttempts) return false;
      if (row.code_hash !== sha256(code)) {
        await query('UPDATE otp_requests SET attempts = attempts + 1 WHERE id = $1', [row.id]);
        return false;
      }
      await query('UPDATE otp_requests SET consumed_at = now() WHERE id = $1', [row.id]);
      return true;
    },
    async lastRequestedAt(phone) {
      const row = await queryOne<{ ms: number }>(
        `SELECT (EXTRACT(EPOCH FROM created_at) * 1000)::bigint AS ms
         FROM otp_requests WHERE phone = $1 ORDER BY created_at DESC LIMIT 1`,
        [phone],
      );
      return row ? Number(row.ms) : null;
    },
    async countPhoneLastHour(phone) {
      const row = await queryOne<{ n: number }>(
        `SELECT count(*)::int AS n FROM otp_requests
         WHERE phone = $1 AND created_at > now() - interval '1 hour'`,
        [phone],
      );
      return row?.n ?? 0;
    },
  };
}

export function createOtpStore(): OtpStore {
  return config.otp.store === 'memory' ? createMemoryOtpStore() : createPgOtpStore();
}
