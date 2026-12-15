export type TabKey = 'Home' | 'VoiceSearch' | 'CreatorUpload' | 'Inbox' | 'Profile';

export interface TabMeta {
  key: TabKey;
  label: string;
  symbol: string;
}

export const TABS: TabMeta[] = [
  { key: 'Home', label: 'Feed', symbol: '◉' },
  { key: 'VoiceSearch', label: 'Voice', symbol: '◎' },
  { key: 'CreatorUpload', label: 'Create', symbol: '+' },
  { key: 'Inbox', label: 'Inbox', symbol: '✉' },
  { key: 'Profile', label: 'Profile', symbol: '◈' },
];
