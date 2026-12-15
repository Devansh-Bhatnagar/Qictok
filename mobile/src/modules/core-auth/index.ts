import type { MobileModule } from '../types';
import { AuthScreen } from './AuthScreen';

export const coreAuthModule: MobileModule = {
  id: 'core-auth',
  version: '1.0.0',
  dependsOn: ['core'],
  screens: [{ name: 'Auth', component: AuthScreen }],
};
