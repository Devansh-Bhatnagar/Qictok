import { Router } from 'express';
import { requireAuth } from '../../core/middleware/auth';
import type { BackendModule } from '../../core/modules/types';

export const BACKGROUNDS_CATALOG = [
  { id: 'none', name: 'Real Scene', kind: 'none', accent: '#05060A' },
  { id: 'aurora_night', name: 'Aurora Night', kind: 'shader', accent: '#5CE1FF' },
  { id: 'tokyo_rain', name: 'Tokyo Rain', kind: 'blur_bokeh', accent: '#9B7BFF' },
  { id: 'warm_studio', name: 'Warm Studio', kind: 'backdrop', accent: '#FFD8A8' },
  { id: 'soft_blur', name: 'Portrait Blur', kind: 'blur', accent: '#F4F6FB' },
];

export const backgroundReplaceModule: BackendModule = {
  id: 'background-replace',
  version: '1.0.0',
  dependsOn: ['creator-upload'],
  register(app) {
    const r = Router();
    r.get('/backgrounds/config', requireAuth, (_req, res) => {
      res.json({ backgrounds: BACKGROUNDS_CATALOG });
    });
    app.use(r);
  },
};
