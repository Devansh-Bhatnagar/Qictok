import React from 'react';
import type { MobileModule } from '../types';
import { BackgroundPicker } from './BackgroundPicker';

export const backgroundReplaceModule: MobileModule = {
  id: 'background-replace',
  version: '1.0.0',
  dependsOn: ['creator-upload'],
  slots: [
    {
      slot: 'upload.controls',
      id: 'background-picker',
      order: 20,
      render: (props) => (
        <BackgroundPicker
          selectedId={props.backgroundId}
          onSelect={props.setBackgroundId}
        />
      ),
    },
  ],
};
