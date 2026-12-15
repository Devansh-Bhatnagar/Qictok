import React from 'react';
import type { MobileModule } from '../types';
import { CreatorProfileScreen } from './CreatorProfileScreen';
import { StoriesStrip } from './StoriesStrip';
import { StoryViewerScreen } from './StoryViewerScreen';

export const storiesProfileModule: MobileModule = {
  id: 'stories-profile',
  version: '1.0.0',
  dependsOn: ['feed'],
  tab: 'Profile',
  screens: [
    { name: 'Profile', component: CreatorProfileScreen },
    { name: 'CreatorProfile', component: CreatorProfileScreen },
    { name: 'StoryViewer', component: StoryViewerScreen },
  ],
  slots: [
    {
      slot: 'feed.top',
      id: 'stories-strip',
      order: 10,
      render: (props) => <StoriesStrip navigate={props.navigate} />,
    },
  ],
};
