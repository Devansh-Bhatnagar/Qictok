import React from 'react';

export interface SlotProps {
  post?: any;
  active?: boolean;
  onReact?: (reaction: string, method?: string) => void;
  navigate?: (name: string, params?: any) => void;
  onCaptureDetected?: () => void;
  [key: string]: any;
}

export type SlotEntry = {
  id: string;
  order: number;
  render: (props: SlotProps) => React.ReactNode;
};

const slotRegistry = new Map<string, SlotEntry[]>();

export function setSlotEntries(map: Map<string, SlotEntry[]>) {
  slotRegistry.clear();
  for (const [k, v] of map.entries()) {
    slotRegistry.set(
      k,
      [...v].sort((a, b) => a.order - b.order),
    );
  }
}

export function getSlotEntries(slotName: string): SlotEntry[] {
  return slotRegistry.get(slotName) ?? [];
}

export const SlotHost: React.FC<{ name: string; props?: SlotProps }> = ({ name, props = {} }) => {
  const entries = getSlotEntries(name);
  if (entries.length === 0) return null;
  return (
    <>
      {entries.map((entry) => (
        <React.Fragment key={entry.id}>{entry.render(props)}</React.Fragment>
      ))}
    </>
  );
};
