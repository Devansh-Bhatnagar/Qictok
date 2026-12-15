import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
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
  colors,
  friendlyError,
  GlassCard,
  GradientButton,
  Orb,
  radius,
  Screen,
  spacing,
  triggerHaptic,
  type,
  useSession,
} from '../../core';

export const AuthScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { signIn, signInDemo, mockMode, setMockMode } = useSession();
  const [phone, setPhone] = useState('+919000000001');
  const [code, setCode] = useState('123456');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const requestOtp = async () => {
    setError(null);
    setHint(null);
    if (!/^\+?[1-9]\d{7,14}$/.test(phone.trim())) {
      setError('Enter a valid phone number in international format, e.g. +919000000001.');
      return;
    }
    setBusy(true);
    try {
      if (mockMode) {
        triggerHaptic('selection');
        setStep('otp');
        setCooldown(30);
        setHint('Mock OTP ready: enter 123456');
      } else {
        const res = await api.post('/auth/otp/request', { phone: phone.trim() });
        triggerHaptic('selection');
        setStep('otp');
        setCooldown(res.resendInSeconds ?? 30);
        if (res.devCode) setHint(`Dev OTP: ${res.devCode}`);
      }
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async () => {
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    setBusy(true);
    try {
      if (mockMode) {
        if (code.trim() !== '123456') {
          throw new Error('In Mock Mode use 123456 (or tap Quick Demo Sign-In).');
        }
        await signInDemo();
        triggerHaptic('notificationSuccess');
        navigation.replace('MainTabs');
        return;
      }
      const res = await api.post('/auth/otp/verify', {
        phone: phone.trim(),
        code: code.trim(),
      });
      await signIn({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        user: res.user,
      });
      triggerHaptic('notificationSuccess');
      if (res.isNewUser || !res.user.onboarded) {
        navigation.replace('Onboarding');
      } else {
        navigation.replace('MainTabs');
      }
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen noPadding>
      <AuroraSweep height={240} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brandHeader}>
            <Orb size={62} />
            <Text style={[type.wordmark, { marginTop: spacing.md }]}>Q I C T O K</Text>
            <Text style={[type.title, { marginTop: spacing.lg, textAlign: 'center' }]}>
              Ambient moments, tuned to you
            </Text>
            <Text style={[type.caption, { marginTop: spacing.xs, textAlign: 'center' }]}>
              Sign in with your phone number. No password required.
            </Text>
          </View>

          <GlassCard style={styles.card}>
            <View style={styles.modeRow}>
              <Text style={type.caption}>
                Environment: <Text style={{ color: colors.cyan }}>{mockMode ? 'Mock Mode' : 'Live API'}</Text>
              </Text>
              <TouchableOpacity
                onPress={() => setMockMode(!mockMode)}
                style={styles.modePill}
              >
                <Text style={type.chip}>Switch to {mockMode ? 'Live' : 'Mock'}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="+919000000001"
              placeholderTextColor={colors.textFaint}
              style={styles.input}
              editable={step === 'phone' || !busy}
            />

            {step === 'otp' ? (
              <>
                <Text style={[styles.label, { marginTop: spacing.md }]}>6-Digit Code</Text>
                <TextInput
                  value={code}
                  onChangeText={setCode}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="123456"
                  placeholderTextColor={colors.textFaint}
                  style={styles.input}
                />
              </>
            ) : null}

            {hint ? <Text style={[type.caption, styles.hint]}>{hint}</Text> : null}
            {error ? <Text style={[type.caption, styles.error]}>{error}</Text> : null}

            {step === 'phone' ? (
              <GradientButton
                label="Send Code"
                onPress={requestOtp}
                loading={busy}
                style={{ marginTop: spacing.lg }}
              />
            ) : (
              <>
                <GradientButton
                  label="Verify & Enter"
                  onPress={verifyOtp}
                  loading={busy}
                  style={{ marginTop: spacing.lg }}
                />
                <View style={styles.resendRow}>
                  <TouchableOpacity onPress={() => setStep('phone')}>
                    <Text style={type.caption}>Change phone</Text>
                  </TouchableOpacity>
                  <TouchableOpacity disabled={cooldown > 0} onPress={requestOtp}>
                    <Text style={[type.caption, { color: cooldown > 0 ? colors.textFaint : colors.cyan }]}>
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </GlassCard>

          <TouchableOpacity
            onPress={async () => {
              if (mockMode) {
                await signInDemo();
                navigation.replace('MainTabs');
                return;
              }
              setError(null);
              setBusy(true);
              try {
                await api.post('/auth/otp/request', { phone: '+919000000001' }).catch(() => undefined);
                const res = await api.post('/auth/otp/verify', {
                  phone: '+919000000001',
                  code: '123456',
                });
                await signIn({
                  accessToken: res.accessToken,
                  refreshToken: res.refreshToken,
                  user: res.user,
                });
                triggerHaptic('notificationSuccess');
                navigation.replace(res.user?.onboarded ? 'MainTabs' : 'Onboarding');
              } catch (e) {
                setError(friendlyError(e));
              } finally {
                setBusy(false);
              }
            }}
            style={styles.demoBtn}
          >
            <Text style={styles.demoBtnText}>
              {mockMode ? 'Continue as Demo User (@you)' : 'Quick Demo Login (Live Backend)'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  card: {
    marginBottom: spacing.lg,
  },
  modeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modePill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  label: {
    color: colors.textDim,
    fontSize: 12.5,
    marginBottom: spacing.xs,
    fontWeight: '600',
  },
  input: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
  hint: { color: colors.cyan, marginTop: spacing.sm },
  error: { color: colors.danger, marginTop: spacing.sm },
  primaryBtn: {
    marginTop: spacing.lg,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: colors.bg,
    fontWeight: '700',
    fontSize: 15,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  demoBtn: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
  },
  demoBtnText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 13.5,
  },
});
