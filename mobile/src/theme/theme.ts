import { borderRadius } from './borderRadius';
import { colors, gradients } from './colors';
import { dimensions } from './dimensions';
import { shadows } from './shadows';
import { spacing } from './spacing';
import { typography } from './typography';

export const theme = {
  colors,
  gradients,
  radius: borderRadius,
  spacing,
  type: typography,
  dimensions,
  shadows,
} as const;

export { colors, gradients, borderRadius as radius, spacing, typography as type, dimensions, shadows };
