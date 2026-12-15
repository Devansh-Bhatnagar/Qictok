import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { api, Chip, colors, GlassCard, Screen, spacing, type, useSession } from '../../core';

export const PrivacyChatSettingsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { mockMode } = useSession();
  const [whoCanMessage, setWhoCanMessage] = useState<'everyone' | 'followers' | 'nobody'>('everyone');
  const [whoCanCall, setWhoCanCall] = useState<'everyone' | 'followers' | 'nobody'>('everyone');
  const [readReceipts, setReadReceipts] = useState(true);
  const [screenshotAlerts, setScreenshotAlerts] = useState(true);
  const [blocked, setBlocked] = useState<any[]>([]);

  useEffect(() => {
    if (mockMode) return;
    api.get('/me/chat-settings').then((r) => {
      if (r.whoCanMessage) setWhoCanMessage(r.whoCanMessage);
      if (r.whoCanCall) setWhoCanCall(r.whoCanCall);
      if (typeof r.readReceipts === 'boolean') setReadReceipts(r.readReceipts);
      if (typeof r.screenshotAlerts === 'boolean') setScreenshotAlerts(r.screenshotAlerts);
    }).catch(() => undefined);
    api.get('/chat/blocks').then((r) => setBlocked(r.items ?? [])).catch(() => undefined);
  }, [mockMode]);

  const updateSetting = async (patch: Record<string, any>) => {
    if (!mockMode) {
      await api.put('/me/chat-settings', patch).catch(() => undefined);
    }
  };

  const unblock = async (uid: string) => {
    setBlocked((prev) => prev.filter((b) => b.id !== uid));
    if (!mockMode) await api.del(`/chat/blocks/${uid}`).catch(() => undefined);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={type.body}>← Back</Text>
        </TouchableOpacity>
        <Text style={type.title}>Chat & Call Safety</Text>
      </View>
      <ScrollView>
        <GlassCard style={styles.card}>
          <Text style={type.subtitle}>Who can message you</Text>
          <View style={styles.chips}>
            {(['everyone', 'followers', 'nobody'] as const).map((opt) => (
              <Chip
                key={opt}
                label={opt}
                active={whoCanMessage === opt}
                onPress={() => {
                  setWhoCanMessage(opt);
                  updateSetting({ whoCanMessage: opt });
                }}
              />
            ))}
          </View>
        </GlassCard>

        <GlassCard style={styles.card}>
          <Text style={type.subtitle}>Who can call you</Text>
          <View style={styles.chips}>
            {(['everyone', 'followers', 'nobody'] as const).map((opt) => (
              <Chip
                key={opt}
                label={opt}
                active={whoCanCall === opt}
                onPress={() => {
                  setWhoCanCall(opt);
                  updateSetting({ whoCanCall: opt });
                }}
              />
            ))}
          </View>
        </GlassCard>

        <GlassCard style={styles.card}>
          <View style={styles.row}>
            <Text style={type.body}>Read Receipts</Text>
            <Switch
              value={readReceipts}
              onValueChange={(v) => {
                setReadReceipts(v);
                updateSetting({ readReceipts: v });
              }}
            />
          </View>
          <View style={[styles.row, { marginTop: spacing.md }]}>
            <Text style={type.body}>Screenshot & Recording Alerts</Text>
            <Switch
              value={screenshotAlerts}
              onValueChange={(v) => {
                setScreenshotAlerts(v);
                updateSetting({ screenshotAlerts: v });
              }}
            />
          </View>
        </GlassCard>

        <GlassCard style={styles.card}>
          <Text style={type.subtitle}>Blocked Accounts ({blocked.length})</Text>
          {blocked.map((b) => (
            <View key={b.id} style={[styles.row, { marginTop: spacing.sm }]}>
              <Text style={type.caption}>@{b.handle}</Text>
              <TouchableOpacity onPress={() => unblock(b.id)}>
                <Text style={[type.caption, { color: colors.cyan }]}>Unblock</Text>
              </TouchableOpacity>
            </View>
          ))}
        </GlassCard>
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  card: { marginBottom: spacing.sm },
  chips: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
