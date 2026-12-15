import crypto from 'node:crypto';
import { NextFunction, Request, Response, Router } from 'express';
import { z } from 'zod';
import { config } from '../../core/config';
import { query } from '../../core/db/pool';
import { parse } from '../../core/middleware/errors';

const auditSchema = z.object({
  conversationId: z.string().uuid(),
  reason: z.string().trim().min(4).max(400),
  caseRef: z.string().trim().min(2).max(80),
});

function requireAdminToken(req: Request, res: Response, next: NextFunction) {
  const provided = req.header('x-admin-token') ?? '';
  const expected = config.adminToken;
  // Stealth 404 when admin token is unconfigured or invalid
  if (
    !expected ||
    provided.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
  ) {
    res.status(404).json({ error: 'not_found' });
    return;
  }
  next();
}

async function logAdminAccess(
  adminUserId: string | undefined,
  conversationId: string,
  action: string,
  reason: string,
  caseRef: string,
) {
  await query(
    `INSERT INTO admin_access_log (admin_user_id, conversation_id, action, reason, case_ref)
     VALUES ($1, $2, $3, $4, $5)`,
    [adminUserId ?? null, conversationId, action, reason, caseRef],
  );
}

export function registerChatAdminRoutes(r: Router): void {
  r.post('/admin/chat/read', requireAdminToken, async (req, res, next) => {
    try {
      const body = parse(auditSchema, req.body);
      const adminUser = req.header('x-admin-user') ?? undefined;
      await logAdminAccess(adminUser, body.conversationId, 'read', body.reason, body.caseRef);

      const items = await query<any>(
        `SELECT id, conversation_id AS "conversationId", sender_id AS "senderId", type, body,
                media_url AS "mediaUrl", expires_at AS "expiresAt", hidden_at AS "hiddenAt",
                purge_after AS "purgeAfter", legal_hold AS "legalHold", created_at AS "createdAt"
         FROM messages
         WHERE conversation_id = $1
         ORDER BY created_at ASC`,
        [body.conversationId],
      );
      res.json({ conversationId: body.conversationId, items });
    } catch (e) {
      next(e);
    }
  });

  r.post('/admin/chat/legal-hold', requireAdminToken, async (req, res, next) => {
    try {
      const body = parse(auditSchema, req.body);
      const adminUser = req.header('x-admin-user') ?? undefined;
      await logAdminAccess(adminUser, body.conversationId, 'legal_hold', body.reason, body.caseRef);

      const rows = await query<{ id: string }>(
        `UPDATE messages SET legal_hold = true
         WHERE conversation_id = $1 AND legal_hold = false
         RETURNING id`,
        [body.conversationId],
      );
      res.json({ ok: true, held: rows.length });
    } catch (e) {
      next(e);
    }
  });

  r.post('/admin/chat/legal-hold/release', requireAdminToken, async (req, res, next) => {
    try {
      const body = parse(auditSchema, req.body);
      const adminUser = req.header('x-admin-user') ?? undefined;
      await logAdminAccess(
        adminUser,
        body.conversationId,
        'legal_hold_release',
        body.reason,
        body.caseRef,
      );

      const rows = await query<{ id: string }>(
        `UPDATE messages SET legal_hold = false
         WHERE conversation_id = $1 AND legal_hold = true
         RETURNING id`,
        [body.conversationId],
      );
      res.json({ ok: true, released: rows.length });
    } catch (e) {
      next(e);
    }
  });
}
