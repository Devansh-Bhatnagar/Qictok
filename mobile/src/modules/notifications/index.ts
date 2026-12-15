import type { MobileModule } from '../types';
import { NotificationsScreen } from './NotificationsScreen';

export const notificationsModule: MobileModule = {
  id: 'notifications',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  screens: [{ name: 'Notifications', component: NotificationsScreen }],
};
