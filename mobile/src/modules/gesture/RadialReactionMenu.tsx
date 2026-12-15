import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, GlassCard, radius, REACTION_COLORS, spacing, type } from '../../core';

const REACTIONS = [
  { key: 'love', label: '❤️ Love' },
  { key: 'fire', label: '🔥 Fire' },
  { key: 'wow', label: '✨ Wow' },
  { key: 'haha', label: '😄 Haha' },
  { key: 'clap', label: '👏 Clap' },
  { key: 'save', label: '★ Save' },
  { key: 'replay', label: '↻ Replay' },
  { key: 'dislike', label: '✕ Skip' },
];

export const RadialReactionMenu: React.FC<{
  selectedOverlay: any;
  clearOverlay: () => void;
  onReact: (reaction: string, method?: string) => void;
}> = ({ selectedOverlay, clearOverlay, onReact }) => {
  const visible = selectedOverlay?._trigger === 'radial';
  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade">
      <Pressable style={styles.backdrop} onPress={clearOverlay}>
        <GlassCard strong style={styles.panel}>
          <Text style={type.subtitle}>Quick Reaction Ring</Text>
          <Text style={[type.caption, { marginTop: 4, marginBottom: spacing.md }]}>
            Long-press, air-swipe, or tap to tune your feed immediately.
          </Text>
          <View style={styles.grid}>
            {REACTIONS.map((item) => (
              <TouchableOpacity
                key={item.key}
                onPress={() => {
                  onReact(item.key, 'long_press');
                  clearOverlay();
                }}
                style={[
                  styles.chip,
                  { borderColor: REACTION_COLORS[item.key] ?? colors.glassBorder },
                ]}
              >
                <Text style={type.body}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </GlassCard>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  panel: { width: '100%' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    width: '47%',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
  },
});
