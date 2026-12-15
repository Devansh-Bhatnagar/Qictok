import { services } from '../../core/modules/context';
import { onClientMessage } from '../../core/realtime/hub';
import type { BackendModule } from '../../core/modules/types';
import { rerankAndPush } from './curator';

export const curatorModule: BackendModule = {
  id: 'curator',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  register() {
    services.provide('curator.rerankAndPush', rerankAndPush);
    onClientMessage('context', async (uid, msg) => {
      await rerankAndPush(
        uid,
        {
          mood: msg.mood,
          localHour: typeof msg.localHour === 'number' ? msg.localHour : undefined,
          dayOfWeek: typeof msg.dayOfWeek === 'number' ? msg.dayOfWeek : undefined,
          locationType: msg.locationType,
        },
        'client_context',
      );
    });
  },
};
