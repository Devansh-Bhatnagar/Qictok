import React from 'react';
import { CommentIcon, RailButton } from '../../core';
import type { MobileModule } from '../types';
import { CommentsModal } from './CommentsModal';

export const commentsModule: MobileModule = {
  id: 'comments',
  version: '1.0.0',
  dependsOn: ['feed'],
  slots: [
    {
      slot: 'feed.actionRail',
      id: 'comments-btn',
      order: 30,
      render: (props) => {
        const count = Number(props.commentCount ?? 0);
        return (
          <RailButton
            svgIcon={<CommentIcon color="#F5F7FF" size={22} />}
            label={count > 0 ? String(count) : 'Comment'}
            onPress={props.onOpenComments}
          />
        );
      },
    },
    {
      slot: 'feed.overlay',
      id: 'comments-modal',
      order: 30,
      render: (props) => (
        <CommentsModal
          selectedOverlay={props.selectedOverlay}
          clearOverlay={props.clearOverlay}
          onCommentAdded={props.onCommentAdded}
        />
      ),
    },
  ],
};
