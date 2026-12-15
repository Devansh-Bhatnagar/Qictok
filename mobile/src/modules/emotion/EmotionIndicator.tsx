import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  api,
  colors,
  gradients,
  radius,
  runOnDeviceEmotionFusion,
  spacing,
  triggerHaptic,
  type,
  useSession,
} from '../../core';

export const EmotionIndicator: React.FC<{ post: any; active: boolean }> = ({ post, active }) => {
  const insets = useSafeAreaInsets();
  const { consents, mockMode } = useSession();
  const [pulseLabel, setPulseLabel] = useState<string | null>(null);
  const [bloom, setBloom] = useState(false);

  if (!active || !consents.biometrics) return null;

  const sampleEmotion = async () => {
    triggerHaptic('selection');
    const local = runOnDeviceEmotionFusion({
      smile: 0.86,
      browFurrow: 0.05,
      eyeWiden: 0.42,
      gazeOnScreenRatio: 0.94,
      watchCompletion: 0.85,
      heartRateBpm: 76,
      baselineBpm: 68,
    });
    setPulseLabel(`${local.label} · ${Math.round(local.confidence * 100)}%`);
    if (local.label === 'liked') {
      setBloom(true);
      setTimeout(() => setBloom(false), 1800);
    }

    if (!mockMode && post?.id) {
      await api
        .post('/emotion/infer', {
          postId: post.id,
          watchCompletion: 0.85,
          face: { smile: 0.86, browFurrow: 0.05, eyeWiden: 0.42 },
          gaze: { onScreenRatio: 0.94, fixationMs: 4200 },
          heartRate: consents.health ? { bpm: 76, baselineBpm: 68, source: 'wearable', quality: 0.9 } : undefined,
        })
        .catch(() => undefined);
    }
  };

  return (
    <View style={[styles.wrap, { top: insets.top + 148 }]}>
      <TouchableOpacity onPress={sampleEmotion} activeOpacity={0.85}>
        <LinearGradient
          colors={bloom ? gradients.cta : gradients.glassRim}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.rim}
        >
          <LinearGradient
            colors={
              bloom
                ? ['rgba(255,122,198,0.28)', 'rgba(155,123,255,0.24)']
                : ['rgba(15,20,34,0.82)', 'rgba(8,10,18,0.88)']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.pill}
          >
            <View style={[styles.dot, bloom && { backgroundColor: colors.pink }]} />
            <Text style={type.chip}>{pulseLabel ?? 'Biometric pulse ready'}</Text>
          </LinearGradient>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.md,
  },
  rim: {
    borderRadius: radius.pill,
    padding: 1,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.cyan,
  },
});
