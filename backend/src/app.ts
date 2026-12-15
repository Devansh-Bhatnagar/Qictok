import cors from 'cors';
import express from 'express';
import { config } from './core/config';
import { errorHandler } from './core/middleware/errors';
import { createContext } from './core/modules/context';
import type { BackendModule, ModuleContext } from './core/modules/types';
import { loadModules } from './modules/registry';

/** Builds the API from the enabled modules (MODULES_ENABLED). Route URLs are the same as before the split. */
export function createApp(modules: BackendModule[] = loadModules(config.modulesEnabled)): {
  app: express.Express;
  ctx: ModuleContext;
  modules: BackendModule[];
} {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '2mb' }));

  const ctx = createContext(modules.map((m) => m.id));
  for (const m of modules) m.register(app, ctx);

  app.use((_req, res) => {
    res.status(404).json({ error: 'not_found' });
  });
  app.use(errorHandler);
  return { app, ctx, modules };
}
