import React from 'react';
import type { MobileModule } from '../types';
import { RadialReactionMenu } from './RadialReactionMenu';
import { SavedScreen } from './SavedScreen';

export const gestureModule: MobileModule = {
  id: 'gesture',
  version: '1.0.0',
  dependsOn: ['feed'],
  screens: [{ name: 'Saved', component: SavedScreen }],
  slots: [
    {
      slot: 'feed.overlay',
      id: 'radial-reactions',
      order: 20,
      render: (props) => (
        <RadialReactionMenu
          selectedOverlay={props.selectedOverlay}
          clearOverlay={props.clearOverlay}
          onReact={props.onReact}
        />
      ),
    },
  ],
};
