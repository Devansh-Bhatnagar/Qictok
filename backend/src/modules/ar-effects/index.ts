import { Router } from 'express';
import { requireAuth } from '../../core/middleware/auth';
import type { BackendModule } from '../../core/modules/types';

export const AR_EFFECTS_CATALOG = [
  { id: 'none', name: 'Off', trigger: 'always', intensity: 0 },
  { id: 'halo_crown', name: 'Cyan Halo', trigger: 'smile', intensity: 0.8 },
  { id: 'prism_trails', name: 'Prism Trails', trigger: 'motion', intensity: 0.7 },
  { id: 'spark_eyes', name: 'Starlight Eyes', trigger: 'blink', intensity: 0.6 },
  { id: 'beat_aura', name: 'Beat Aura', trigger: 'audio_peak', intensity: 0.9 },
];

export const arEffectsModule: BackendModule = {
  id: 'ar-effects',
  version: '1.0.0',
  dependsOn: ['creator-upload'],
  register(app) {
    const r = Router();
    r.get('/effects/config', requireAuth, (_req, res) => {
      res.json({ effects: AR_EFFECTS_CATALOG });
    });
    app.use(r);
  },
};
