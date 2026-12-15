import React from 'react';
import { Share } from 'react-native';
import { config, NavInboxIcon, RailButton } from '../../core';
import type { MobileModule } from '../types';

export const shareModule: MobileModule = {
  id: 'share',
  version: '1.0.0',
  dependsOn: ['feed'],
  slots: [
    {
      slot: 'feed.actionRail',
      id: 'share-btn',
      order: 40,
      render: (props) => (
        <RailButton
          svgIcon={<NavInboxIcon color="#F5F7FF" size={21} />}
          label="Share"
          onPress={() => {
            const url = `${config.shareBaseUrl}/p/${props.post?.id ?? ''}`;
            Share.share({
              message: `${props.post?.caption ?? 'Watch on QICTOK'} — ${url}`,
              url,
            }).catch(() => undefined);
          }}
        />
      ),
    },
  ],
};
