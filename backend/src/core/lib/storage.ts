import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { config } from '../config';

/**
 * Object storage for media and voice messages.
 * - S3-compatible presigned PUT (AWS Signature V4, no SDK). NEEDS KEY: STORAGE_BUCKET,
 *   STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY (+ STORAGE_ENDPOINT for R2/MinIO, STORAGE_PUBLIC_BASE_URL).
 * - Without keys: development fallback, the app PUTs to this server (/media/local/<key>) and files
 *   are served from /uploads. Not for production.
 */
export interface UploadTarget {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  headers: Record<string, string>;
  dev: boolean;
}

const s = config.storage;
export const storageConfigured = () => Boolean(s.bucket && s.accessKeyId && s.secretAccessKey);

const hmac = (key: crypto.BinaryLike, data: string) => crypto.createHmac('sha256', key).update(data).digest();
const hex = (data: string) => crypto.createHash('sha256').update(data).digest('hex');
const enc = (v: string) => encodeURIComponent(v).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/** AWS SigV4 query-string presign for a PUT. Exported for unit tests. */
export function presignPut(key: string, contentType: string, expiresSeconds = 900, now = new Date()): string {
  const host = s.endpoint ? new URL(s.endpoint).host : `${s.bucket}.s3.${s.region}.amazonaws.com`;
  const pathPart = s.endpoint ? `/${s.bucket}/${key.split('/').map(enc).join('/')}` : `/${key.split('/').map(enc).join('/')}`;
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const date = amzDate.slice(0, 8);
  const scope = `${date}/${s.region}/s3/aws4_request`;
  const params: Record<string, string> = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${s.accessKeyId}/${scope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expiresSeconds),
    'X-Amz-SignedHeaders': 'content-type;host',
  };
  const qs = Object.keys(params).sort().map((k) => `${enc(k)}=${enc(params[k]!)}`).join('&');
  const canonical = ['PUT', pathPart, qs, `content-type:${contentType}\nhost:${host}\n`, 'content-type;host', 'UNSIGNED-PAYLOAD'].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, hex(canonical)].join('\n');
  const kSigning = hmac(hmac(hmac(hmac(`AWS4${s.secretAccessKey}`, date), s.region), 's3'), 'aws4_request');
  const sig = crypto.createHmac('sha256', kSigning).update(toSign).digest('hex');
  return `${s.endpoint ? new URL(s.endpoint).origin : `https://${host}`}${pathPart}?${qs}&X-Amz-Signature=${sig}`;
}

export function createUploadTarget(folder: string, ext: string, contentType: string): UploadTarget {
  const key = `${folder}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  if (storageConfigured()) {
    const publicUrl = s.publicBaseUrl ? `${s.publicBaseUrl.replace(/\/$/, '')}/${key}` : `https://${s.bucket}.s3.${s.region}.amazonaws.com/${key}`;
    return { uploadUrl: presignPut(key, contentType), publicUrl, key, headers: { 'content-type': contentType }, dev: false };
  }
  const base = s.publicServerUrl.replace(/\/$/, '');
  return { uploadUrl: `${base}/media/local/${key}`, publicUrl: `${base}/uploads/${key}`, key, headers: { 'content-type': contentType }, dev: true };
}

/** Dev fallback writer (only used when storage keys are missing). Keys are validated to stay inside the folder. */
export function writeLocal(key: string, body: Buffer): void {
  if (!/^[a-z-]+\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.[a-z0-9]{2,4}$/.test(key)) throw new Error('bad_key');
  const file = path.join(path.resolve(s.localDir), key);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body);
}

/** Public URL for a stored key (S3 public base, bucket URL, or the dev /uploads path). */
export function publicUrlFor(key: string): string {
  if (storageConfigured()) return s.publicBaseUrl ? `${s.publicBaseUrl.replace(/\/$/, '')}/${key}` : `https://${s.bucket}.s3.${s.region}.amazonaws.com/${key}`;
  return `${s.publicServerUrl.replace(/\/$/, '')}/uploads/${key}`;
}
