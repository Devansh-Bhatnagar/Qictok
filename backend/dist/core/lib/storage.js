"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.storageConfigured = void 0;
exports.presignPut = presignPut;
exports.createUploadTarget = createUploadTarget;
exports.writeLocal = writeLocal;
exports.publicUrlFor = publicUrlFor;
const crypto_1 = __importDefault(require("crypto"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const config_1 = require("../config");
const s = config_1.config.storage;
const storageConfigured = () => Boolean(s.bucket && s.accessKeyId && s.secretAccessKey);
exports.storageConfigured = storageConfigured;
const hmac = (key, data) => crypto_1.default.createHmac('sha256', key).update(data).digest();
const hex = (data) => crypto_1.default.createHash('sha256').update(data).digest('hex');
const enc = (v) => encodeURIComponent(v).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
/** AWS SigV4 query-string presign for a PUT. Exported for unit tests. */
function presignPut(key, contentType, expiresSeconds = 900, now = new Date()) {
    const host = s.endpoint ? new URL(s.endpoint).host : `${s.bucket}.s3.${s.region}.amazonaws.com`;
    const pathPart = s.endpoint ? `/${s.bucket}/${key.split('/').map(enc).join('/')}` : `/${key.split('/').map(enc).join('/')}`;
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const date = amzDate.slice(0, 8);
    const scope = `${date}/${s.region}/s3/aws4_request`;
    const params = {
        'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
        'X-Amz-Credential': `${s.accessKeyId}/${scope}`,
        'X-Amz-Date': amzDate,
        'X-Amz-Expires': String(expiresSeconds),
        'X-Amz-SignedHeaders': 'content-type;host',
    };
    const qs = Object.keys(params).sort().map((k) => `${enc(k)}=${enc(params[k])}`).join('&');
    const canonical = ['PUT', pathPart, qs, `content-type:${contentType}\nhost:${host}\n`, 'content-type;host', 'UNSIGNED-PAYLOAD'].join('\n');
    const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, hex(canonical)].join('\n');
    const kSigning = hmac(hmac(hmac(hmac(`AWS4${s.secretAccessKey}`, date), s.region), 's3'), 'aws4_request');
    const sig = crypto_1.default.createHmac('sha256', kSigning).update(toSign).digest('hex');
    return `${s.endpoint ? new URL(s.endpoint).origin : `https://${host}`}${pathPart}?${qs}&X-Amz-Signature=${sig}`;
}
function createUploadTarget(folder, ext, contentType) {
    const key = `${folder}/${new Date().toISOString().slice(0, 10)}/${crypto_1.default.randomUUID()}.${ext}`;
    if ((0, exports.storageConfigured)()) {
        const publicUrl = s.publicBaseUrl ? `${s.publicBaseUrl.replace(/\/$/, '')}/${key}` : `https://${s.bucket}.s3.${s.region}.amazonaws.com/${key}`;
        return { uploadUrl: presignPut(key, contentType), publicUrl, key, headers: { 'content-type': contentType }, dev: false };
    }
    const base = s.publicServerUrl.replace(/\/$/, '');
    return { uploadUrl: `${base}/media/local/${key}`, publicUrl: `${base}/uploads/${key}`, key, headers: { 'content-type': contentType }, dev: true };
}
/** Dev fallback writer (only used when storage keys are missing). Keys are validated to stay inside the folder. */
function writeLocal(key, body) {
    if (!/^[a-z-]+\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.[a-z0-9]{2,4}$/.test(key))
        throw new Error('bad_key');
    const file = path_1.default.join(path_1.default.resolve(s.localDir), key);
    fs_1.default.mkdirSync(path_1.default.dirname(file), { recursive: true });
    fs_1.default.writeFileSync(file, body);
}
/** Public URL for a stored key (S3 public base, bucket URL, or the dev /uploads path). */
function publicUrlFor(key) {
    if ((0, exports.storageConfigured)())
        return s.publicBaseUrl ? `${s.publicBaseUrl.replace(/\/$/, '')}/${key}` : `https://${s.bucket}.s3.${s.region}.amazonaws.com/${key}`;
    return `${s.publicServerUrl.replace(/\/$/, '')}/uploads/${key}`;
}
//# sourceMappingURL=storage.js.map