import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { colors, gradients } from '../theme';

interface AvatarProps {
  name: string;
  uri?: string | null;
  size?: number;
  ring?: boolean;
  seen?: boolean;
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  uri,
  size = 44,
  ring = false,
  seen = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safeUri = uri && !uri.includes('pravatar.cc') ? uri : null;

  useEffect(() => {
    setImgFailed(false);
  }, [safeUri]);

  const initials = name
    .split(/\s+/)
    .map((p) => p.replace(/[^a-zA-Z0-9]/g, '')[0]?.toUpperCase() ?? '')
    .filter(Boolean)
    .slice(0, 2)
    .join('');

  const inner = (
    <View
      style={[
        styles.placeholder,
        { width: size, height: size, borderRadius: size / 2, overflow: 'hidden' },
      ]}
    >
      <Text style={[styles.initials, { fontSize: Math.round(size * 0.36) }]}>
        {initials || 'Q'}
      </Text>
      {safeUri && !imgFailed ? (
        <Image
          source={{ uri: safeUri }}
          onError={() => setImgFailed(true)}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: size,
            height: size,
            borderRadius: size / 2,
          }}
        />
      ) : null}
    </View>
  );

  if (!ring) return inner;

  return (
    <LinearGradient
      colors={seen ? ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.12)'] : gradients.orb}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: size + 6,
        height: size + 6,
        borderRadius: (size + 6) / 2,
        padding: 3,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={styles.ringGap}>{inner}</View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: '#171C30',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.text,
    fontWeight: '700',
  },
  ringGap: {
    backgroundColor: colors.bg,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.bg,
    overflow: 'hidden',
  },
});
