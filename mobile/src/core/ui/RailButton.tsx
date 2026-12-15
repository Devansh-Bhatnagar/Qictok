import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { colors, gradients, shadows } from '../theme';

interface RailButtonProps {
  icon?: string;
  svgIcon?: React.ReactNode;
  label: string;
  labelColor?: string;
  active?: boolean;
  activeBorderColors?: (string | number)[];
  onPress?: () => void;
}

export const RailButton: React.FC<RailButtonProps> = ({
  icon,
  svgIcon,
  label,
  labelColor,
  active = false,
  activeBorderColors,
  onPress,
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.82}
      style={styles.wrap}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <LinearGradient
        colors={active ? (activeBorderColors ?? gradients.cta) : gradients.glassRim}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.rim, active ? shadows.glowCyan : shadows.card]}
      >
        <LinearGradient
          colors={
            active
              ? ['rgba(92,225,255,0.24)', 'rgba(255,122,198,0.24)']
              : ['rgba(14,17,30,0.78)', 'rgba(8,10,18,0.86)']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.inner}
        >
          {svgIcon ? (
            <View style={styles.svgSlot}>{svgIcon}</View>
          ) : (
            <Text style={[styles.icon, active && { color: colors.cyan }]}>{icon}</Text>
          )}
        </LinearGradient>
      </LinearGradient>
      <Text style={[styles.label, active && { color: colors.text }, labelColor ? { color: labelColor } : null]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
  },
  rim: {
    width: 44,
    height: 44,
    borderRadius: 22,
    padding: 1.2,
  },
  inner: {
    flex: 1,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    color: colors.text,
    fontSize: 16,
  },
  label: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
    textShadowColor: 'rgba(0, 0, 0, 0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
