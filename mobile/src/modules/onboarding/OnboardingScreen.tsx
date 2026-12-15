import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  api,
  AuroraSweep,
  Chip,
  colors,
  friendlyError,
  GlassCard,
  GradientButton,
  radius,
  Screen,
  spacing,
  triggerHaptic,
  type,
  useSession,
} from '../../core';

const INTEREST_TAGS = [
  'street_food',
  'travel',
  'mountains',
  'sunrise',
  'sunset',
  'music',
  'dance',
  'art',
  'fashion',
  'city',
  'nature',
  'lofi',
  'beach',
  'calm',
];

export const OnboardingScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { session, mockMode, updateUser } = useSession();
  const [displayName, setDisplayName] = useState(session?.user.displayName ?? 'You');
  const [selected, setSelected] = useState<string[]>(['street_food', 'travel', 'sunset']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (tag: string) => {
    triggerHaptic('selection');
    setSelected((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const finish = async () => {
    setError(null);
    if (selected.length < 3) {
      setError('Pick at least 3 vibes so your feed feels personal.');
      return;
    }
    setBusy(true);
    try {
      if (!mockMode) {
        await api.patch('/me/profile', { displayName: displayName.trim() || 'QICTOK User' });
        await api.put('/me/interests', { tags: selected });
      }
      await updateUser({
        displayName: displayName.trim() || 'QICTOK User',
        onboarded: true,
      });
      triggerHaptic('notificationSuccess');
      navigation.replace('Permissions');
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen noPadding>
      <AuroraSweep height={220} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={type.wordmark}>Q I C T O K</Text>
        <Text style={[type.title, { marginTop: spacing.lg }]}>Tune your ambient feed</Text>
        <Text style={[type.caption, { marginTop: spacing.xs, marginBottom: spacing.lg }]}>
          Select 3 or more vibes. You can refine them anytime.
        </Text>

        <GlassCard style={{ marginBottom: spacing.lg }}>
          <Text style={styles.label}>Display Name</Text>
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Your name"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
          />
        </GlassCard>

        <View style={styles.grid}>
          {INTEREST_TAGS.map((tag) => (
            <Chip
              key={tag}
              label={`#${tag}`}
              active={selected.includes(tag)}
              onPress={() => toggle(tag)}
            />
          ))}
        </View>

        {error ? <Text style={[type.caption, { color: colors.danger, marginTop: spacing.md }]}>{error}</Text> : null}

        <GradientButton
          label={`Continue (${selected.length} selected)`}
          onPress={finish}
          loading={busy}
          style={{ marginTop: spacing.xl }}
        />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: 40 },
  label: { color: colors.textDim, fontSize: 12.5, marginBottom: spacing.xs, fontWeight: '600' },
  input: {
    height: 46,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontSize: 15,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  btn: {
    marginTop: spacing.xl,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: colors.bg, fontWeight: '700', fontSize: 15 },
});
