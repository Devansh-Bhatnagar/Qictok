import type { MobileModule } from '../types';
import { OnboardingScreen } from './OnboardingScreen';

export const onboardingModule: MobileModule = {
  id: 'onboarding',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  screens: [{ name: 'Onboarding', component: OnboardingScreen }],
};
