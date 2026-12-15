import { Platform } from 'react-native';

export const shadows = {
  glowCyan: Platform.select({
    ios: {
      shadowColor: '#5CE1FF',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.45,
      shadowRadius: 16,
    },
    default: { elevation: 8 },
  }),
  glowSoft: Platform.select({
    ios: {
      shadowColor: '#9B7BFF',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
    },
    default: { elevation: 6 },
  }),
  card: Platform.select({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.35,
      shadowRadius: 18,
    },
    default: { elevation: 5 },
  }),
} as const;
