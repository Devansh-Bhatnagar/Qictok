import type { MobileModule } from '../types';

export const curatorModule: MobileModule = {
  id: 'curator',
  version: '1.0.0',
  dependsOn: ['core-auth'],
};
