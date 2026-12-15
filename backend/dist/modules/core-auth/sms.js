"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSmsSender = createSmsSender;
exports.canRequestOtp = canRequestOtp;
const config_1 = require("../../core/config");
const pool_1 = require("../../core/db/pool");
const consoleSender = {
    provider: 'console',
    async sendOtp(phone, code) {
        console.log(`[OTP console] phone=${phone} code=${code}`);
    },
};
const twilioSender = {
    provider: 'twilio',
    async sendOtp(phone, code) {
        const { twilioSid, twilioToken, twilioFrom } = config_1.config.sms;
        if (!twilioSid || !twilioToken || !twilioFrom) {
            throw new Error('Twilio credentials missing');
        }
        const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
        const body = new URLSearchParams({
            To: phone,
            From: twilioFrom,
            Body: `Your QICTOK code is ${code}. Expires in 5 minutes.`,
        });
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
            method: 'POST',
            headers: {
                authorization: `Basic ${auth}`,
                'content-type': 'application/x-www-form-urlencoded',
            },
            body,
        });
        if (!res.ok) {
            const txt = await res.text();
            throw new Error(`Twilio SMS failed (${res.status}): ${txt}`);
        }
    },
};
const msg91Sender = {
    provider: 'msg91',
    async sendOtp(phone, code) {
        const { msg91Key, msg91TemplateId } = config_1.config.sms;
        if (!msg91Key || !msg91TemplateId) {
            throw new Error('MSG91 credentials missing');
        }
        const res = await fetch('https://control.msg91.com/api/v5/otp', {
            method: 'POST',
            headers: {
                authkey: msg91Key,
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                template_id: msg91TemplateId,
                mobile: phone.replace(/^\+/, ''),
                otp: code,
            }),
        });
        if (!res.ok) {
            const txt = await res.text();
            throw new Error(`MSG91 SMS failed (${res.status}): ${txt}`);
        }
    },
};
function createSmsSender() {
    if (config_1.config.otp.smsProvider === 'twilio')
        return twilioSender;
    if (config_1.config.otp.smsProvider === 'msg91')
        return msg91Sender;
    return consoleSender;
}
async function canRequestOtp(phone, ip) {
    const recent = await (0, pool_1.queryOne)(`SELECT EXTRACT(EPOCH FROM (now() - created_at))::float AS age_sec
     FROM otp_requests WHERE phone = $1 ORDER BY created_at DESC LIMIT 1`, [phone]);
    if (recent && config_1.config.otp.resendSeconds > 0 && recent.age_sec < config_1.config.otp.resendSeconds) {
        return {
            allowed: false,
            reason: 'resend_cooldown',
            retryAfterSeconds: Math.ceil(config_1.config.otp.resendSeconds - recent.age_sec),
        };
    }
    const hourCount = await (0, pool_1.queryOne)(`SELECT count(*)::int AS n FROM otp_requests WHERE phone = $1 AND created_at > now() - interval '1 hour'`, [phone]);
    if ((hourCount?.n ?? 0) >= config_1.config.otp.perPhonePerHour) {
        return { allowed: false, reason: 'phone_rate_limit', retryAfterSeconds: 3600 };
    }
    // Per-IP rate check kept lightweight in pg fallback via memory map in otpStore
    void ip;
    return { allowed: true };
}
//# sourceMappingURL=sms.js.map