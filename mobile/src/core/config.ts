import { Platform } from 'react-native';
import Config from 'react-native-config';

const defaultApi =
  Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';

export const config = {
  apiUrl: (Config.API_URL || defaultApi).replace(/\/$/, ''),
  wsUrl: `${(Config.API_URL || defaultApi).replace(/\/$/, '').replace(/^http/, 'ws')}/ws`,
  mockMode: (Config.MOCK_MODE ?? 'false') === 'true',
  devAutoLogin: Config.DEV_AUTOLOGIN === 'true',
  modulesEnabled: Config.MODULES_ENABLED ?? 'all',
  shareBaseUrl: (Config.SHARE_BASE_URL || Config.API_URL || defaultApi).replace(/\/$/, ''),
} as const;

export const REACTION_COLORS: Record<string, string> = {
  replay: '#5CE1FF',
  wow: '#FFD8A8',
  haha: '#FFE066',
  fire: '#FF7A59',
  save: '#9B7BFF',
  clap: '#4ADE80',
  love: '#FF7AC6',
  dislike: '#FF6B6B',
};
