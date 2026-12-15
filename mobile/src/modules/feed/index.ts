import type { MobileModule } from '../types';
import { FeedScreen } from './FeedScreen';

export const feedModule: MobileModule = {
  id: 'feed',
  version: '1.0.0',
  dependsOn: ['core-auth', 'curator'],
  tab: 'Home',
  screens: [{ name: 'Feed', component: FeedScreen }],
};
