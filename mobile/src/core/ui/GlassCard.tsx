import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { gradients, radius, shadows, spacing } from '../theme';

interface GlassCardProps {
  children: React.ReactNode;
  strong?: boolean;
  style?: StyleProp<ViewStyle>;
  noPadding?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  strong = false,
  style,
  noPadding = false,
}) => {
  return (
    <LinearGradient
      colors={gradients.glassRim}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.rim, shadows.card, style]}
    >
      <LinearGradient
        colors={strong ? gradients.cardStrong : gradients.cardSurface}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[styles.inner, !noPadding && styles.padded]}
      >
        <View style={styles.topSheen} pointerEvents="none" />
        {children}
      </LinearGradient>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  rim: {
    borderRadius: radius.lg,
    padding: 1,
    overflow: 'hidden',
  },
  inner: {
    borderRadius: radius.lg - 1,
    overflow: 'hidden',
  },
  topSheen: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  padded: {
    padding: spacing.lg,
  },
});
