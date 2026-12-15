import { colors } from './colors';

export const typography = {
  wordmark: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '500' as const,
    letterSpacing: 5,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  subtitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  body: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 21,
  },
  caption: {
    color: colors.textDim,
    fontSize: 12.5,
    lineHeight: 17,
  },
  chip: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '500' as const,
    letterSpacing: 0.2,
  },
} as const;
