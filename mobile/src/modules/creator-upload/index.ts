import type { MobileModule } from '../types';
import { CreatorUploadScreen } from './CreatorUploadScreen';

export const creatorUploadModule: MobileModule = {
  id: 'creator-upload',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  tab: 'CreatorUpload',
  screens: [{ name: 'CreatorUpload', component: CreatorUploadScreen }],
};
