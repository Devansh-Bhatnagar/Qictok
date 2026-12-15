import type { MobileModule } from '../types';
import { VoiceSearchScreen } from './VoiceSearchScreen';

export const voiceSearchModule: MobileModule = {
  id: 'voice-search',
  version: '1.0.0',
  dependsOn: ['feed'],
  tab: 'VoiceSearch',
  screens: [{ name: 'VoiceSearch', component: VoiceSearchScreen }],
};
