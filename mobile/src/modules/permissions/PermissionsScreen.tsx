import React from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { PERMISSIONS, request } from 'react-native-permissions';
import {
  AuroraSweep,
  colors,
  GlassCard,
  GradientButton,
  radius,
  Screen,
  spacing,
  type,
  useSession,
  type ConsentMap,
} from '../../core';

const ITEMS: Array<{
  key: keyof ConsentMap;
  title: string;
  desc: string;
  osPerm?: any;
}> = [
  {
    key: 'camera',
    title: 'Camera (Creator & AR)',
    desc: 'Required to shoot clips, preview filters, and run video calls.',
    osPerm: Platform.OS === 'android' ? PERMISSIONS.ANDROID.CAMERA : PERMISSIONS.IOS.CAMERA,
  },
  {
    key: 'microphone',
    title: 'Microphone (Voice Search & Calls)',
    desc: 'Required for natural-language voice search, voice notes, and calls.',
    osPerm: Platform.OS === 'android' ? PERMISSIONS.ANDROID.RECORD_AUDIO : PERMISSIONS.IOS.MICROPHONE,
  },
  {
    key: 'biometrics',
    title: 'On-Device Emotion Fusion',
    desc: 'Derives liked/neutral mood locally; raw camera frames never leave your device.',
  },
  {
    key: 'health',
    title: 'Heart-Rate Rhythm Context',
    desc: 'Optional wearable or transient rPPG pulse cue; samples are never stored.',
  },
  {
    key: 'location',
    title: 'Ambient Place Context',
    desc: 'Coarse home/commute context for feed pacing.',
    osPerm:
      Platform.OS === 'android'
        ? PERMISSIONS.ANDROID.ACCESS_COARSE_LOCATION
        : PERMISSIONS.IOS.LOCATION_WHEN_IN_USE,
  },
  {
    key: 'notifications',
    title: 'Notifications & Incoming Calls',
    desc: 'Alerts for messages, reactions, and incoming calls.',
  },
];

export const PermissionsScreen: React.FC<{ navigation: any; route?: any }> = ({
  navigation,
  route,
}) => {
  const { consents, setConsent } = useSession();
  const fromSettings = route?.params?.fromSettings === true;

  const toggle = async (item: (typeof ITEMS)[number], value: boolean) => {
    if (value && item.osPerm) {
      await request(item.osPerm).catch(() => undefined);
    }
    await setConsent(item.key, value);
  };

  return (
    <Screen noPadding>
      <AuroraSweep height={200} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={type.wordmark}>P R I V A C Y  &  C O N S E N T</Text>
        <Text style={[type.title, { marginTop: spacing.md }]}>You control every sensor</Text>
        <Text style={[type.caption, { marginTop: spacing.xs, marginBottom: spacing.lg }]}>
          Raw camera frames, gaze coordinates, and heart-rate samples are processed strictly on
          your device and never persisted to servers.
        </Text>

        {ITEMS.map((item) => (
          <GlassCard key={item.key} style={styles.card}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={type.subtitle}>{item.title}</Text>
                <Text style={[type.caption, { marginTop: 3 }]}>{item.desc}</Text>
              </View>
              <Switch
                value={consents[item.key]}
                onValueChange={(v) => toggle(item, v)}
              />
            </View>
          </GlassCard>
        ))}

        <GradientButton
          label={fromSettings ? 'Save & Return' : 'Enter QICTOK'}
          onPress={() =>
            fromSettings ? navigation.goBack() : navigation.replace('MainTabs')
          }
          style={{ marginTop: spacing.md }}
        />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: 40 },
  card: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  doneBtn: {
    marginTop: spacing.md,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { color: colors.bg, fontWeight: '700', fontSize: 15 },
});
