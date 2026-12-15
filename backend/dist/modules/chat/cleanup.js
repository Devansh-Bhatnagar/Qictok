"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runChatCleanupOnce = runChatCleanupOnce;
exports.startChatCleanupJob = startChatCleanupJob;
const pool_1 = require("../../core/db/pool");
const hub_1 = require("../../core/realtime/hub");
async function runChatCleanupOnce() {
    const expiredRows = await (0, pool_1.query)(`UPDATE messages
     SET hidden_at = now()
     WHERE expires_at IS NOT NULL
       AND expires_at <= now()
       AND hidden_at IS NULL
     RETURNING id, conversation_id`);
    if (expiredRows.length > 0) {
        const byConv = new Map();
        for (const row of expiredRows) {
            byConv.set(row.conversation_id, [...(byConv.get(row.conversation_id) ?? []), row.id]);
        }
        for (const [conversationId, messageIds] of byConv.entries()) {
            const members = await (0, pool_1.query)('SELECT user_id FROM conversation_members WHERE conversation_id = $1', [conversationId]);
            (0, hub_1.emitToUsers)(members.map((m) => m.user_id), { type: 'message:expired', conversationId, messageIds });
        }
    }
    const purgedRows = await (0, pool_1.query)(`DELETE FROM messages
     WHERE purge_after IS NOT NULL
       AND purge_after <= now()
       AND legal_hold = false
     RETURNING id`);
    return { expired: expiredRows.length, purged: purgedRows.length };
}
function startChatCleanupJob(intervalSeconds) {
    const ms = Math.max(1, intervalSeconds) * 1000;
    const timer = setInterval(() => {
        runChatCleanupOnce().catch((err) => {
            console.warn('[chat cleanup] sweep error:', err.message);
        });
    }, ms);
    return () => clearInterval(timer);
}
//# sourceMappingURL=cleanup.js.map