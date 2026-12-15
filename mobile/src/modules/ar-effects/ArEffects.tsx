import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Circle } from '@shopify/react-native-skia';
import { Chip, colors, spacing, type } from '../../core';

export const AR_EFFECTS = [
  { id: 'none', name: 'Off', color: 'transparent' },
  { id: 'halo_crown', name: 'Cyan Halo', color: colors.cyan },
  { id: 'prism_trails', name: 'Prism Trails', color: colors.violet },
  { id: 'spark_eyes', name: 'Starlight Eyes', color: colors.warm },
  { id: 'beat_aura', name: 'Beat Aura', color: colors.pink },
];

export const ArEffectSkiaLayer: React.FC<{ effectId: string; width: number; height: number }> = ({
  effectId,
  width,
  height,
}) => {
  if (!effectId || effectId === 'none') return null;
  const eff = AR_EFFECTS.find((e) => e.id === effectId);
  const color = eff?.color ?? colors.cyan;
  return (
    <>
      <Circle cx={width * 0.5} cy={height * 0.34} r={46} color={color} opacity={0.35} />
      <Circle cx={width * 0.25} cy={height * 0.22} r={14} color={colors.warm} opacity={0.45} />
      <Circle cx={width * 0.78} cy={height * 0.45} r={18} color={colors.pink} opacity={0.4} />
    </>
  );
};

export const ArEffectPicker: React.FC<{
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ selectedId, onSelect }) => {
  return (
    <>
      <Text style={[type.caption, { marginBottom: spacing.xs }]}>AR Overlay</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {AR_EFFECTS.map((e) => (
          <Chip
            key={e.id}
            label={e.name}
            accent={colors.pink}
            active={selectedId === e.id}
            onPress={() => onSelect(e.id)}
          />
        ))}
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingBottom: spacing.sm },
});
