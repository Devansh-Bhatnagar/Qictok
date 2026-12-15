import type { MobileModule } from '../types';
import { CallScreen } from './CallScreen';
import { CallsHistoryScreen } from './CallsHistoryScreen';

export const callingModule: MobileModule = {
  id: 'calling',
  version: '1.0.0',
  dependsOn: ['core-auth', 'chat'],
  screens: [
    { name: 'CallsHistory', component: CallsHistoryScreen },
    { name: 'Call', component: CallScreen },
  ],
};
