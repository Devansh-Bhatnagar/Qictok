import React from 'react';
import { Platform, StatusBar, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

/**
 * Persistent top system StatusBar shield so clock, network, and battery
 * icons always remain legible on dark aurora surfaces (including Android
 * edge-to-edge mode and full-bleed feed clips).
 */
export const SystemStatusBar: React.FC = () => {
  const insets = useSafeAreaInsets();
  const topHeight =
    insets.top > 0
      ? insets.top
      : Platform.OS === 'android'
        ? (StatusBar.currentHeight ?? 24)
        : 0;

  if (topHeight <= 0) return null;

  return (
    <View pointerEvents="none" style={[styles.bar, { height: topHeight }]}>
      <LinearGradient
        colors={['#05060A', 'rgba(8, 11, 20, 0.92)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['rgba(92, 225, 255, 0.24)', 'rgba(155, 123, 255, 0.20)', 'rgba(255, 122, 198, 0.14)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.hairline}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.bg,
    justifyContent: 'flex-end',
    zIndex: 50,
    elevation: 12,
  },
  hairline: {
    height: 1,
    width: '100%',
  },
});
