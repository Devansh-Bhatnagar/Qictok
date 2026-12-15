import type { MobileModule } from '../types';
import { ChatThreadScreen } from './ChatThreadScreen';
import { InboxScreen } from './InboxScreen';
import { PrivacyChatSettingsScreen } from './PrivacyChatSettingsScreen';

export const chatModule: MobileModule = {
  id: 'chat',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  tab: 'Inbox',
  screens: [
    { name: 'Inbox', component: InboxScreen },
    { name: 'ChatThread', component: ChatThreadScreen },
    { name: 'PrivacyChatSettings', component: PrivacyChatSettingsScreen },
  ],
};
