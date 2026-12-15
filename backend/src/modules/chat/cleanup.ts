import { query } from '../../core/db/pool';
import { emitToUsers } from '../../core/realtime/hub';

export async function runChatCleanupOnce(): Promise<{ expired: number; purged: number }> {
  const expiredRows = await query<{ id: string; conversation_id: string }>(
    `UPDATE messages
     SET hidden_at = now()
     WHERE expires_at IS NOT NULL
       AND expires_at <= now()
       AND hidden_at IS NULL
     RETURNING id, conversation_id`,
  );

  if (expiredRows.length > 0) {
    const byConv = new Map<string, string[]>();
    for (const row of expiredRows) {
      byConv.set(row.conversation_id, [...(byConv.get(row.conversation_id) ?? []), row.id]);
    }
    for (const [conversationId, messageIds] of byConv.entries()) {
      const members = await query<{ user_id: string }>(
        'SELECT user_id FROM conversation_members WHERE conversation_id = $1',
        [conversationId],
      );
      emitToUsers(
        members.map((m) => m.user_id),
        { type: 'message:expired', conversationId, messageIds },
      );
    }
  }

  const purgedRows = await query<{ id: string }>(
    `DELETE FROM messages
     WHERE purge_after IS NOT NULL
       AND purge_after <= now()
       AND legal_hold = false
     RETURNING id`,
  );

  return { expired: expiredRows.length, purged: purgedRows.length };
}

export function startChatCleanupJob(intervalSeconds: number): () => void {
  const ms = Math.max(1, intervalSeconds) * 1000;
  const timer = setInterval(() => {
    runChatCleanupOnce().catch((err) => {
      console.warn('[chat cleanup] sweep error:', (err as Error).message);
    });
  }, ms);
  return () => clearInterval(timer);
}
