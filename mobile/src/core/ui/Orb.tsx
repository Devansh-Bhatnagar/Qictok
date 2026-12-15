import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, gradients, shadows } from '../theme';

interface OrbProps {
  size?: number;
  label?: string;
  listening?: boolean;
  onPress?: () => void;
}

export const Orb: React.FC<OrbProps> = ({
  size = 68,
  label,
  listening = false,
  onPress,
}) => {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(listening ? 1.18 : 1.08, {
          duration: listening ? 600 : 1800,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(1, {
          duration: listening ? 600 : 1800,
          easing: Easing.inOut(Easing.ease),
        }),
      ),
      -1,
      false,
    );
  }, [listening, pulse]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: listening ? 0.55 : 0.3,
  }));

  const body = (
    <View style={[styles.wrap, { width: size + 28, height: size + 28 }]}>
      <Animated.View
        style={[
          styles.haloOuter,
          { width: size + 26, height: size + 26, borderRadius: (size + 26) / 2 },
          haloStyle,
        ]}
      />
      <Animated.View
        style={[
          styles.halo,
          { width: size + 18, height: size + 18, borderRadius: (size + 18) / 2 },
          haloStyle,
        ]}
      />
      <LinearGradient
        colors={gradients.orb}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.core,
          shadows.glowCyan,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.42)',
          },
        ]}
      >
        <View
          style={[
            styles.innerGlow,
            { width: size * 0.48, height: size * 0.48, borderRadius: size * 0.24 },
          ]}
        />
        {label ? <Text style={styles.label}>{label}</Text> : null}
      </LinearGradient>
    </View>
  );

  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label || 'QICTOK Orb'}>
      {body}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloOuter: {
    position: 'absolute',
    backgroundColor: colors.violet,
    opacity: 0.25,
  },
  halo: {
    position: 'absolute',
    backgroundColor: colors.cyan,
  },
  core: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerGlow: {
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  label: {
    position: 'absolute',
    color: colors.bg,
    fontWeight: '700',
    fontSize: 12,
  },
});
