import type { MobileModule } from '../types';
import { PermissionsScreen } from './PermissionsScreen';

export const permissionsModule: MobileModule = {
  id: 'permissions',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  screens: [{ name: 'Permissions', component: PermissionsScreen }],
};
