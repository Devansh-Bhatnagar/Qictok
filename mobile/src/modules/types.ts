import type React from 'react';
import type { TabKey } from '../core/navigation/tabs';

export interface ScreenRegistration {
  name: string;
  component: React.ComponentType<any>;
  title?: string;
}

export interface SlotContribution {
  slot: string;
  id: string;
  order?: number;
  render: (props: any) => React.ReactNode;
}

export interface MobileModule {
  id: string;
  version: string;
  dependsOn: string[];
  tab?: TabKey;
  screens?: ScreenRegistration[];
  slots?: SlotContribution[];
}
