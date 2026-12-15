import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  api,
  Avatar,
  colors,
  gradients,
  Screen,
  spacing,
  triggerHaptic,
  type,
  useSession,
  VideoClip,
} from '../../core';

export const StoryViewerScreen: React.FC<{ navigation: any; route: any }> = ({
  navigation,
  route,
}) => {
  const insets = useSafeAreaInsets();
  const { mockMode } = useSession();
  const ring = route?.params?.ring;
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!mockMode && ring?.storyId) {
      api.post(`/stories/${ring.storyId}/view`, {}).catch(() => undefined);
    }
  }, [mockMode, ring?.storyId]);

  if (!ring) {
    return (
      <Screen>
        <Text style={type.body}>Story unavailable</Text>
      </Screen>
    );
  }

  return (
    <View style={styles.root}>
      {ring.mediaKind === 'image' && ring.mediaUrl ? (
        <Image source={{ uri: ring.mediaUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <VideoClip url={ring.mediaUrl} active paused={paused} caption={ring.caption} />
      )}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => {
          triggerHaptic('selection');
          setPaused((p) => !p);
        }}
      />

      <LinearGradient
        colors={['rgba(5,6,10,0.82)', 'transparent']}
        style={[styles.topScrim, { paddingTop: insets.top + 10 }]}
        pointerEvents="box-none"
      >
        {/* Story status progress bar */}
        <View style={styles.progressTrack}>
          <LinearGradient
            colors={gradients.cta}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.progressFill}
          />
        </View>

        <View style={styles.topRow}>
          <Avatar name={ring.displayName} uri={ring.avatarUrl} size={36} ring />
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <Text style={type.subtitle}>{ring.displayName}</Text>
            <Text style={type.caption}>@{ring.handle}</Text>
          </View>
          <Pressable onPress={() => navigation.goBack()} style={styles.closeBtn}>
            <Text style={{ color: colors.text, fontSize: 18 }}>✕</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <LinearGradient
        colors={['transparent', 'rgba(5,6,10,0.82)']}
        style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 16) + 20 }]}
        pointerEvents="none"
      >
        <Text style={type.body}>{ring.caption}</Text>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  progressFill: {
    height: '100%',
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(11,14,24,0.72)',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
});
