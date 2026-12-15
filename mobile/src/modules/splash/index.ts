import type { MobileModule } from '../types';
import { SplashScreen } from './SplashScreen';

export const splashModule: MobileModule = {
  id: 'splash',
  version: '1.0.0',
  dependsOn: ['core'],
  screens: [{ name: 'Splash', component: SplashScreen }],
};
