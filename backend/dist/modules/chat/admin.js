"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerChatAdminRoutes = registerChatAdminRoutes;
const node_crypto_1 = __importDefault(require("node:crypto"));
const zod_1 = require("zod");
const config_1 = require("../../core/config");
const pool_1 = require("../../core/db/pool");
const errors_1 = require("../../core/middleware/errors");
const auditSchema = zod_1.z.object({
    conversationId: zod_1.z.string().uuid(),
    reason: zod_1.z.string().trim().min(4).max(400),
    caseRef: zod_1.z.string().trim().min(2).max(80),
});
function requireAdminToken(req, res, next) {
    const provided = req.header('x-admin-token') ?? '';
    const expected = config_1.config.adminToken;
    // Stealth 404 when admin token is unconfigured or invalid
    if (!expected ||
        provided.length !== expected.length ||
        !node_crypto_1.default.timingSafeEqual(Buffer.from(provided), Buffer.from(expected))) {
        res.status(404).json({ error: 'not_found' });
        return;
    }
    next();
}
async function logAdminAccess(adminUserId, conversationId, action, reason, caseRef) {
    await (0, pool_1.query)(`INSERT INTO admin_access_log (admin_user_id, conversation_id, action, reason, case_ref)
     VALUES ($1, $2, $3, $4, $5)`, [adminUserId ?? null, conversationId, action, reason, caseRef]);
}
function registerChatAdminRoutes(r) {
    r.post('/admin/chat/read', requireAdminToken, async (req, res, next) => {
        try {
            const body = (0, errors_1.parse)(auditSchema, req.body);
            const adminUser = req.header('x-admin-user') ?? undefined;
            await logAdminAccess(adminUser, body.conversationId, 'read', body.reason, body.caseRef);
            const items = await (0, pool_1.query)(`SELECT id, conversation_id AS "conversationId", sender_id AS "senderId", type, body,
                media_url AS "mediaUrl", expires_at AS "expiresAt", hidden_at AS "hiddenAt",
                purge_after AS "purgeAfter", legal_hold AS "legalHold", created_at AS "createdAt"
         FROM messages
         WHERE conversation_id = $1
         ORDER BY created_at ASC`, [body.conversationId]);
            res.json({ conversationId: body.conversationId, items });
        }
        catch (e) {
            next(e);
        }
    });
    r.post('/admin/chat/legal-hold', requireAdminToken, async (req, res, next) => {
        try {
            const body = (0, errors_1.parse)(auditSchema, req.body);
            const adminUser = req.header('x-admin-user') ?? undefined;
            await logAdminAccess(adminUser, body.conversationId, 'legal_hold', body.reason, body.caseRef);
            const rows = await (0, pool_1.query)(`UPDATE messages SET legal_hold = true
         WHERE conversation_id = $1 AND legal_hold = false
         RETURNING id`, [body.conversationId]);
            res.json({ ok: true, held: rows.length });
        }
        catch (e) {
            next(e);
        }
    });
    r.post('/admin/chat/legal-hold/release', requireAdminToken, async (req, res, next) => {
        try {
            const body = (0, errors_1.parse)(auditSchema, req.body);
            const adminUser = req.header('x-admin-user') ?? undefined;
            await logAdminAccess(adminUser, body.conversationId, 'legal_hold_release', body.reason, body.caseRef);
            const rows = await (0, pool_1.query)(`UPDATE messages SET legal_hold = false
         WHERE conversation_id = $1 AND legal_hold = true
         RETURNING id`, [body.conversationId]);
            res.json({ ok: true, released: rows.length });
        }
        catch (e) {
            next(e);
        }
    });
}
//# sourceMappingURL=admin.js.map