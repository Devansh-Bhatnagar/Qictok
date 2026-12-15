import React from 'react';
import type { MobileModule } from '../types';
import { EmotionIndicator } from './EmotionIndicator';

export const emotionModule: MobileModule = {
  id: 'emotion',
  version: '1.0.0',
  dependsOn: ['feed', 'permissions'],
  slots: [
    {
      slot: 'feed.overlay',
      id: 'emotion-pulse',
      order: 10,
      render: (props) => <EmotionIndicator post={props.post} active={props.active} />,
    },
  ],
};
