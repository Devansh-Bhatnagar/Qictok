import React from 'react';
import type { MobileModule } from '../types';
import { FilterStrip } from './FilterStrip';

export const filtersModule: MobileModule = {
  id: 'filters',
  version: '1.0.0',
  dependsOn: ['creator-upload'],
  slots: [
    {
      slot: 'upload.controls',
      id: 'filter-strip',
      order: 10,
      render: (props) => (
        <FilterStrip selectedId={props.filterId} onSelect={props.setFilterId} />
      ),
    },
  ],
};
