import { Router } from 'express';
import { query } from '../../core/db/pool';
import { connectedUserCount } from '../../core/realtime/hub';
import type { BackendModule } from '../../core/modules/types';

export const coreModule: BackendModule = {
  id: 'core',
  version: '1.0.0',
  dependsOn: [],
  register(app, ctx) {
    const r = Router();
    r.get('/health', async (_req, res) => {
      let db = 'down';
      try {
        await query('SELECT 1');
        db = 'up';
      } catch {
        db = 'down';
      }
      res.status(db === 'up' ? 200 : 503).json({
        status: db === 'up' ? 'ok' : 'degraded',
        db,
        modules: ctx.enabled,
        wsClients: connectedUserCount(),
        uptimeSec: Math.round(process.uptime()),
      });
    });
    app.use(r);
  },
};
