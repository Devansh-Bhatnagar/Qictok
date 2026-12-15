import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  api,
  colors,
  friendlyError,
  GlassCard,
  radius,
  Screen,
  spacing,
  type,
  useSession,
} from '../../core';

export const SettingsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { session, mockMode, setMockMode, signOut } = useSession();
  const [exportPreview, setExportPreview] = useState<string | null>(null);

  const exportData = async () => {
    try {
      if (mockMode) {
        setExportPreview(
          JSON.stringify(
            {
              user: session?.user,
              privacyNote: 'Biometrics are processed transiently on-device.',
            },
            null,
            2,
          ),
        );
        return;
      }
      const res = await api.get('/me/export');
      setExportPreview(JSON.stringify(res, null, 2).slice(0, 500));
    } catch (e) {
      Alert.alert('Export failed', friendlyError(e));
    }
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Delete QICTOK Account',
      'This permanently removes your profile, clips, messages, and consent records.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: async () => {
            if (!mockMode) {
              await api.del('/me').catch(() => undefined);
            }
            await signOut();
            navigation.reset({ index: 0, routes: [{ name: 'Auth' }] });
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={type.body}>← Back</Text>
        </TouchableOpacity>
        <Text style={type.title}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <GlassCard style={styles.card}>
          <Text style={type.subtitle}>{session?.user.displayName ?? 'QICTOK User'}</Text>
          <Text style={[type.caption, { color: colors.cyan }]}>
            @{session?.user.handle ?? 'you'}
          </Text>
        </GlassCard>

        <GlassCard style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={type.subtitle}>Offline Mock Mode</Text>
              <Text style={type.caption}>
                Switch off to connect to your live Node.js + PostgreSQL server.
              </Text>
            </View>
            <Switch value={mockMode} onValueChange={setMockMode} />
          </View>
        </GlassCard>

        <TouchableOpacity
          onPress={() => navigation.navigate('Permissions', { fromSettings: true })}
        >
          <GlassCard style={styles.card}>
            <Text style={type.subtitle}>Privacy & Sensor Consents →</Text>
            <Text style={type.caption}>Camera, mic, biometrics, health, location</Text>
          </GlassCard>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('PrivacyChatSettings')}>
          <GlassCard style={styles.card}>
            <Text style={type.subtitle}>Messaging & Call Safety →</Text>
            <Text style={type.caption}>Who can message/call you, blocked accounts</Text>
          </GlassCard>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('CallsHistory')}>
          <GlassCard style={styles.card}>
            <Text style={type.subtitle}>Call History →</Text>
            <Text style={type.caption}>Recent encrypted voice & video calls</Text>
          </GlassCard>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('ModuleLab')}>
          <GlassCard style={styles.card}>
            <Text style={type.subtitle}>Developer Module Lab →</Text>
            <Text style={type.caption}>Inspect enabled modules & mood override</Text>
          </GlassCard>
        </TouchableOpacity>

        <TouchableOpacity onPress={exportData} style={styles.btnSecondary}>
          <Text style={type.body}>Download My Data (JSON)</Text>
        </TouchableOpacity>

        {exportPreview ? (
          <GlassCard style={styles.card}>
            <Text style={[type.caption, { color: colors.cyan }]}>{exportPreview}</Text>
          </GlassCard>
        ) : null}

        <TouchableOpacity
          onPress={async () => {
            await signOut();
            navigation.reset({ index: 0, routes: [{ name: 'Auth' }] });
          }}
          style={styles.btnSecondary}
        >
          <Text style={type.body}>Sign Out</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={confirmDeleteAccount} style={styles.btnDanger}>
          <Text style={{ color: colors.danger, fontWeight: '700' }}>Delete Account</Text>
        </TouchableOpacity>
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  card: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  btnSecondary: {
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  btnDanger: {
    height: 46,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
});
