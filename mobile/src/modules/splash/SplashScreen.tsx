import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { api, AuroraSweep, colors, Orb, Screen, spacing, type, useSession } from '../../core';

export const SplashScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { ready, session, mockMode } = useSession();
  const [status, setStatus] = useState('Initializing ambient stream...');

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      if (!mockMode) {
        try {
          await api.get('/app/bootstrap');
          if (!cancelled) setStatus('Connected to QICTOK Cloud');
        } catch {
          if (!cancelled) setStatus('Offline fallback ready');
        }
      } else {
        setStatus('Ambient Mock Studio Ready');
      }
      await new Promise<void>((r) => setTimeout(r, 900));
      if (cancelled) return;
      if (!session) {
        navigation.replace('Auth');
      } else if (!session.user.onboarded) {
        navigation.replace('Onboarding');
      } else {
        navigation.replace('MainTabs');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, session, mockMode, navigation]);

  return (
    <Screen noPadding>
      <AuroraSweep height={320} />
      <View style={styles.center}>
        <Orb size={92} listening />
        <Text style={[type.wordmark, styles.wordmark]}>Q I C T O K</Text>
        <Text style={[type.caption, styles.sub]}>{status}</Text>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  wordmark: {
    marginTop: spacing.xl,
    color: colors.text,
  },
  sub: {
    marginTop: spacing.sm,
    color: colors.textDim,
  },
});
