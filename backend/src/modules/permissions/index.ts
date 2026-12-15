import { Router } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../../core/db/pool';
import { requireAuth, userId } from '../../core/middleware/auth';
import { parse } from '../../core/middleware/errors';
import { services } from '../../core/modules/context';
import type { BackendModule } from '../../core/modules/types';

export const CONSENT_KINDS = [
  'camera',
  'microphone',
  'biometrics',
  'health',
  'location',
  'notifications',
] as const;

export type ConsentKind = (typeof CONSENT_KINDS)[number];

const consentPatchSchema = z.object({
  camera: z.boolean().optional(),
  microphone: z.boolean().optional(),
  biometrics: z.boolean().optional(),
  health: z.boolean().optional(),
  location: z.boolean().optional(),
  notifications: z.boolean().optional(),
});

export async function getConsentMap(uid: string): Promise<Record<ConsentKind, boolean>> {
  const rows = await query<{ kind: ConsentKind; granted: boolean }>(
    'SELECT kind, granted FROM consents WHERE user_id = $1',
    [uid],
  );
  const map: Record<ConsentKind, boolean> = {
    camera: false,
    microphone: false,
    biometrics: false,
    health: false,
    location: false,
    notifications: false,
  };
  for (const row of rows) map[row.kind] = row.granted;
  return map;
}

export async function hasConsent(uid: string, kind: ConsentKind): Promise<boolean> {
  const row = await queryOne<{ granted: boolean }>(
    'SELECT granted FROM consents WHERE user_id = $1 AND kind = $2',
    [uid, kind],
  );
  return Boolean(row?.granted);
}

export const permissionsModule: BackendModule = {
  id: 'permissions',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  register(app) {
    services.provide('permissions.hasConsent', hasConsent);
    const r = Router();

    r.get('/me/consents', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        res.json({ consents: await getConsentMap(uid) });
      } catch (e) {
        next(e);
      }
    });

    r.put('/me/consents', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const patch = parse(consentPatchSchema, req.body);
        for (const kind of CONSENT_KINDS) {
          const val = patch[kind];
          if (typeof val === 'boolean') {
            await query(
              `INSERT INTO consents (user_id, kind, granted, updated_at)
               VALUES ($1, $2, $3, now())
               ON CONFLICT (user_id, kind) DO UPDATE SET granted = EXCLUDED.granted, updated_at = now()`,
              [uid, kind, val],
            );
          }
        }
        res.json({ consents: await getConsentMap(uid) });
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
