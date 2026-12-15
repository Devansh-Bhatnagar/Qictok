import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../core/db/pool';
import { parse } from '../../core/middleware/errors';
import type { BackendModule } from '../../core/modules/types';

const querySchema = z.object({
  clientVersion: z.string().max(32).optional(),
});

export const splashModule: BackendModule = {
  id: 'splash',
  version: '1.0.0',
  dependsOn: ['core'],
  register(app, ctx) {
    const r = Router();
    r.get('/app/bootstrap', async (req, res, next) => {
      try {
        parse(querySchema, req.query);
        let db = true;
        try {
          await query('SELECT 1');
        } catch {
          db = false;
        }
        res.json({
          app: 'QICTOK',
          apiVersion: '1.0.0',
          minClientVersion: '1.0.0',
          maintenance: false,
          db,
          enabledModules: ctx.enabled,
          serverTime: new Date().toISOString(),
        });
      } catch (e) {
        next(e);
      }
    });
    app.use(r);
  },
};
