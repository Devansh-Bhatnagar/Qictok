import { Router } from 'express';
import { query, queryOne } from '../../core/db/pool';
import { requireAuth, userId } from '../../core/middleware/auth';
import type { BackendModule } from '../../core/modules/types';

export const settingsModule: BackendModule = {
  id: 'settings',
  version: '1.0.0',
  dependsOn: ['core-auth', 'permissions'],
  register(app, ctx) {
    const r = Router();

    r.get('/settings', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const [profile, interests, consents, blocks] = await Promise.all([
          queryOne<any>(
            `SELECT u.id, u.phone, p.handle, p.display_name AS "displayName", p.avatar_url AS "avatarUrl", p.bio
             FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = $1`,
            [uid],
          ),
          query<{ tag: string }>('SELECT tag FROM interests WHERE user_id = $1 ORDER BY weight DESC', [uid]),
          query<{ kind: string; granted: boolean }>('SELECT kind, granted FROM consents WHERE user_id = $1', [uid]),
          ctx.isEnabled('chat')
            ? query<{ blocked_id: string }>('SELECT blocked_id FROM user_blocks WHERE blocker_id = $1', [uid]).catch(() => [])
            : Promise.resolve([]),
        ]);

        res.json({
          account: profile,
          interests: interests.map((i) => i.tag),
          consents: Object.fromEntries(consents.map((c) => [c.kind, c.granted])),
          blockedCount: blocks.length,
          modulesEnabled: ctx.enabled,
          appInfo: {
            name: 'QICTOK',
            version: '1.0.0',
          },
        });
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
