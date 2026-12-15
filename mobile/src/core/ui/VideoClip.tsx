import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Video, { ViewType } from 'react-native-video';
import { colors, gradients, shadows, type } from '../theme';

interface VideoClipProps {
  url?: string | null;
  active: boolean;
  paused?: boolean;
  muted?: boolean;
  accentColor?: string;
  caption?: string;
}

export const VideoClip: React.FC<VideoClipProps> = ({
  url,
  active,
  paused = false,
  muted = false,
  accentColor = colors.cyan,
  caption,
}) => {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const flashOpacity = useRef(new Animated.Value(0)).current;
  const flashScale = useRef(new Animated.Value(0.85)).current;
  const prevPaused = useRef(paused);

  useEffect(() => {
    setFailed(false);
    setReady(false);
  }, [url, active]);

  useEffect(() => {
    if (prevPaused.current !== paused && active) {
      prevPaused.current = paused;
      if (!paused) {
        flashOpacity.setValue(0.95);
        flashScale.setValue(0.9);
        Animated.parallel([
          Animated.timing(flashScale, { toValue: 1.15, duration: 360, useNativeDriver: true }),
          Animated.timing(flashOpacity, { toValue: 0, duration: 380, useNativeDriver: true }),
        ]).start();
      }
    }
  }, [paused, active, flashOpacity, flashScale]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={['#0B0F1C', '#14112B', '#05060A']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.ambientBlob,
          { backgroundColor: accentColor, opacity: active ? 0.18 : 0.08 },
        ]}
      />
      {active && url && !failed ? (
        <Video
          source={{ uri: url }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          viewType={ViewType.TEXTURE}
          shutterColor="transparent"
          hideShutterView
          repeat
          muted={muted}
          paused={!active || paused}
          onReadyForDisplay={() => setReady(true)}
          onError={() => setFailed(true)}
          playInBackground={false}
          playWhenInactive={false}
        />
      ) : (
        <View style={styles.fallbackCenter}>
          <Text style={[type.caption, { color: accentColor }]}>
            {caption || 'QICTOK Ambient Stream'}
          </Text>
        </View>
      )}
      {active && url && !failed && !ready ? (
        <View style={styles.fallbackCenter} pointerEvents="none">
          <ActivityIndicator color={accentColor} />
        </View>
      ) : null}
      {active && paused ? (
        <View style={styles.fallbackCenter} pointerEvents="none">
          <LinearGradient
            colors={gradients.orb}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.pauseRim, shadows.glowCyan]}
          >
            <View style={styles.pauseCircle}>
              <Text style={styles.pausePlayIcon}>▶</Text>
            </View>
          </LinearGradient>
        </View>
      ) : null}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.fallbackCenter,
          { opacity: flashOpacity, transform: [{ scale: flashScale }] },
        ]}
      >
        <LinearGradient
          colors={gradients.orb}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.pauseRim, shadows.glowCyan]}
        >
          <View style={styles.pauseCircle}>
            <Text style={styles.pausePlayIcon}>▶</Text>
          </View>
        </LinearGradient>
      </Animated.View>
      <LinearGradient
        colors={gradients.scrimTop}
        style={styles.topScrim}
        pointerEvents="none"
      />
      <LinearGradient
        colors={gradients.scrimBottom}
        style={styles.bottomScrim}
        pointerEvents="none"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  ambientBlob: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    top: '22%',
    alignSelf: 'center',
  },
  fallbackCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  pauseRim: {
    width: 76,
    height: 76,
    borderRadius: 38,
    padding: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 37,
    backgroundColor: 'rgba(11,13,20,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pausePlayIcon: {
    color: colors.text,
    fontSize: 28,
    marginLeft: 4,
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 140,
  },
  bottomScrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 240,
  },
});
