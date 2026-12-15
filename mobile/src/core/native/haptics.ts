import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

export function triggerHaptic(
  kind: 'selection' | 'impactLight' | 'notificationSuccess' | 'notificationWarning' = 'selection',
) {
  try {
    ReactNativeHapticFeedback.trigger(kind, {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  } catch {
    // Ignore on headless test environments
  }
}
