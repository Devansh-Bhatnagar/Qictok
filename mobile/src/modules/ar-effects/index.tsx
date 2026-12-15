import React from 'react';
import type { MobileModule } from '../types';
import { ArEffectPicker, ArEffectSkiaLayer } from './ArEffects';

export const arEffectsModule: MobileModule = {
  id: 'ar-effects',
  version: '1.0.0',
  dependsOn: ['creator-upload'],
  slots: [
    {
      slot: 'upload.arOverlay',
      id: 'ar-skia-overlay',
      order: 10,
      render: (props) => (
        <ArEffectSkiaLayer
          effectId={props.arEffectId}
          width={props.width}
          height={props.height}
        />
      ),
    },
    {
      slot: 'upload.controls',
      id: 'ar-picker',
      order: 30,
      render: (props) => (
        <ArEffectPicker selectedId={props.arEffectId} onSelect={props.setArEffectId} />
      ),
    },
  ],
};
