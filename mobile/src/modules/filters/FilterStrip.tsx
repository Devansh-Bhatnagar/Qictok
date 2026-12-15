import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Chip, spacing, type } from '../../core';
import { FILTER_PRESETS } from './presets';

export const FilterStrip: React.FC<{
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ selectedId, onSelect }) => {
  return (
    <>
      <Text style={[type.caption, { marginBottom: spacing.xs }]}>Color Filter</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {FILTER_PRESETS.map((f) => (
          <Chip
            key={f.id}
            label={f.name}
            active={selectedId === f.id}
            onPress={() => onSelect(f.id)}
          />
        ))}
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingBottom: spacing.sm },
});
