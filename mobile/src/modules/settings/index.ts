import type { MobileModule } from '../types';
import { SettingsScreen } from './SettingsScreen';

export const settingsModule: MobileModule = {
  id: 'settings',
  version: '1.0.0',
  dependsOn: ['core-auth', 'permissions'],
  screens: [{ name: 'Settings', component: SettingsScreen }],
};
