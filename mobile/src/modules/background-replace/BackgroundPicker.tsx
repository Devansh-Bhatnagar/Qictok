import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Chip, colors, spacing, type } from '../../core';

export const BACKGROUNDS = [
  { id: 'none', name: 'Real Scene', tint: '#05060A' },
  { id: 'aurora_night', name: 'Aurora Night', tint: colors.cyan },
  { id: 'tokyo_rain', name: 'Tokyo Rain', tint: colors.violet },
  { id: 'warm_studio', name: 'Warm Studio', tint: colors.warm },
  { id: 'soft_blur', name: 'Portrait Blur', tint: colors.pink },
];

export const BackgroundPicker: React.FC<{
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ selectedId, onSelect }) => {
  return (
    <>
      <Text style={[type.caption, { marginBottom: spacing.xs }]}>Background Scene</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {BACKGROUNDS.map((b) => (
          <Chip
            key={b.id}
            label={b.name}
            accent={b.tint === '#05060A' ? colors.cyan : b.tint}
            active={selectedId === b.id}
            onPress={() => onSelect(b.id)}
          />
        ))}
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingBottom: spacing.sm },
});
