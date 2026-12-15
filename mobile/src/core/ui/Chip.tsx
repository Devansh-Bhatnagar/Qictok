import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { colors, gradients, radius, spacing, type } from '../theme';

interface ChipProps {
  label: string;
  active?: boolean;
  accent?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  active = false,
  accent = colors.cyan,
  onPress,
  style,
}) => {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[styles.press, style]}>
      <LinearGradient
        colors={active ? gradients.pillActive : gradients.pillIdle}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.chip, active && { borderColor: accent }]}
      >
        <Text style={[type.chip, active && { color: accent, fontWeight: '700' }]}>
          {label}
        </Text>
      </LinearGradient>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  press: {
    alignSelf: 'flex-start',
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
});
