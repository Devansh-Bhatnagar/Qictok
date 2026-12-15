"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
require("dotenv/config");
function num(name, fallback) {
    const v = process.env[name];
    return v === undefined || v === '' ? fallback : Number(v);
}
exports.config = {
    port: num('PORT', 4000),
    env: process.env.NODE_ENV ?? 'development',
    databaseUrl: process.env.DATABASE_URL ?? 'postgres://qictok:qictok@localhost:5432/qictok',
    jwt: {
        accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me',
        refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me',
        accessTtl: process.env.JWT_ACCESS_TTL ?? '15m',
        refreshTtlDays: num('REFRESH_TTL_DAYS', 30),
    },
    /** Comma list of module ids, "all", or empty for the defaults in src/modules/registry.ts. */
    modulesEnabled: process.env.MODULES_ENABLED ?? '',
    otp: {
        smsProvider: process.env.SMS_PROVIDER ?? 'console',
        mockCode: process.env.OTP_MOCK_CODE ?? '',
        ttlSeconds: num('OTP_TTL_SECONDS', 300),
        maxAttempts: 5,
        /** Resend cooldown per phone (matches the 30 s countdown on the OTP screen). */
        resendSeconds: num('OTP_RESEND_SECONDS', 30),
        /** Max OTP requests per phone per hour, and per IP per hour. */
        perPhonePerHour: num('OTP_PER_PHONE_PER_HOUR', 5),
        perIpPerHour: num('OTP_PER_IP_PER_HOUR', 20),
        /** "pg" (default) or "memory" (tests, demos without a database). */
        store: process.env.OTP_STORE ?? 'pg',
    },
    sms: {
        // NEEDS KEY: Twilio
        twilioSid: process.env.TWILIO_ACCOUNT_SID ?? '',
        twilioToken: process.env.TWILIO_AUTH_TOKEN ?? '',
        twilioFrom: process.env.TWILIO_FROM ?? '',
        // NEEDS KEY: MSG91 (India, DLT-registered template)
        msg91Key: process.env.MSG91_AUTH_KEY ?? '',
        msg91TemplateId: process.env.MSG91_TEMPLATE_ID ?? '',
    },
    chat: {
        /** Server keeps hidden messages this many days after expiry, then purges them (unless on legal hold). */
        retentionDays: num('CHAT_RETENTION_DAYS', 45),
        cleanupIntervalSeconds: num('CHAT_CLEANUP_INTERVAL_SECONDS', 300),
    },
    calls: {
        stunUrls: (process.env.STUN_URLS ?? 'stun:stun.l.google.com:19302').split(',').filter(Boolean),
        // NEEDS KEY: coturn with use-auth-secret (static-auth-secret = TURN_SECRET)
        turnUrls: (process.env.TURN_URLS ?? '').split(',').filter(Boolean),
        turnSecret: process.env.TURN_SECRET ?? '',
        turnTtlSeconds: num('TURN_TTL_SECONDS', 3600),
        ringTimeoutSeconds: num('CALL_RING_TIMEOUT_SECONDS', 45),
        perHour: num('CALLS_PER_HOUR', 10),
        perPersonPer10Min: num('CALLS_PER_PERSON_PER_10_MIN', 3),
    },
    storage: {
        // NEEDS KEY: S3-compatible object storage for media and voice messages.
        bucket: process.env.STORAGE_BUCKET ?? '',
        region: process.env.STORAGE_REGION ?? 'ap-south-1',
        endpoint: process.env.STORAGE_ENDPOINT ?? '',
        accessKeyId: process.env.STORAGE_ACCESS_KEY_ID ?? '',
        secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY ?? '',
        publicBaseUrl: process.env.STORAGE_PUBLIC_BASE_URL ?? '',
        /** Dev fallback: files are uploaded to this server and served from /uploads. */
        localDir: process.env.LOCAL_UPLOAD_DIR ?? 'uploads',
        publicServerUrl: process.env.PUBLIC_SERVER_URL ?? 'http://localhost:4000',
    },
    push: {
        // NEEDS KEY: FCM server credentials / APNs key for native push and VoIP CallKit push.
        provider: process.env.PUSH_PROVIDER ?? 'log',
        fcmServerKey: process.env.FCM_SERVER_KEY ?? '',
    },
    adminToken: process.env.ADMIN_TOKEN ?? '',
    stt: {
        provider: process.env.STT_PROVIDER ?? 'mock',
        openaiKey: process.env.OPENAI_API_KEY ?? '',
    },
    emotion: {
        confidenceThreshold: num('EMOTION_CONFIDENCE_THRESHOLD', 0.8),
    },
    corsOrigin: process.env.CORS_ORIGIN ?? '*',
};
if (exports.config.env === 'production' && exports.config.jwt.accessSecret.startsWith('dev-')) {
    throw new Error('Refusing to start in production with development JWT secrets.');
}
//# sourceMappingURL=config.js.map