import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { colors, GlassCard, radius, Screen, spacing, type, useSession } from '../';

export const ModuleLab: React.FC<{ onBack: () => void; enabledIds: string[] }> = ({
  onBack,
  enabledIds,
}) => {
  const { mockMode, setMockMode, mood, setMood, session } = useSession();

  return (
    <Screen>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={type.body}>← Back</Text>
        </TouchableOpacity>
        <Text style={type.title}>Module Lab</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <GlassCard style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={type.subtitle}>Offline Mock Mode</Text>
              <Text style={type.caption}>
                Run full UI flows locally or toggle off to hit Node + PostgreSQL live.
              </Text>
            </View>
            <Switch value={mockMode} onValueChange={setMockMode} />
          </View>
        </GlassCard>

        <GlassCard style={styles.card}>
          <Text style={type.subtitle}>Ambient Mood Override</Text>
          <View style={styles.moodRow}>
            {(['relaxed', 'curious', 'joyful', 'focused', 'tired'] as const).map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setMood(m)}
                style={[styles.pill, mood === m && styles.pillActive]}
              >
                <Text style={[type.chip, mood === m && { color: colors.bg }]}>{m}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </GlassCard>

        <GlassCard style={styles.card}>
          <Text style={type.subtitle}>Active Session</Text>
          <Text style={type.caption}>
            Handle: @{session?.user.handle ?? 'signed_out'} · Modules: {enabledIds.length}
          </Text>
          <View style={styles.tags}>
            {enabledIds.map((id) => (
              <View key={id} style={styles.tag}>
                <Text style={type.caption}>{id}</Text>
              </View>
            ))}
          </View>
        </GlassCard>
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  backBtn: { paddingVertical: spacing.xs, paddingRight: spacing.sm },
  card: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  moodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
  },
  pillActive: { backgroundColor: colors.cyan, borderColor: colors.cyan },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.md },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.glass,
  },
});
