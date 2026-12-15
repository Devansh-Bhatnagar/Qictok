import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Canvas, Circle, ColorMatrix, Fill, Group, Paint } from '@shopify/react-native-skia';
import { colors, radius, SlotHost, type } from '../../core';
import { getFilterMatrix } from '../filters/presets';

interface PreviewCanvasProps {
  mediaUri: string | null;
  filterId: string;
  backgroundId: string;
  arEffectId: string;
  width?: number;
  height?: number;
}

const BG_COLOR_MAP: Record<string, string> = {
  none: '#0E1220',
  aurora_night: '#0A2838',
  tokyo_rain: '#1D143B',
  warm_studio: '#322214',
  soft_blur: '#261428',
};

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({
  mediaUri,
  filterId,
  backgroundId,
  arEffectId,
  width = 280,
  height = 360,
}) => {
  const matrix = getFilterMatrix(filterId);
  const bg = BG_COLOR_MAP[backgroundId] ?? BG_COLOR_MAP.none;

  return (
    <View style={[styles.wrap, { width, height }]}>
      <Canvas style={{ width, height }}>
        <Group
          layer={
            <Paint>
              <ColorMatrix matrix={matrix} />
            </Paint>
          }
        >
          <Fill color={bg} />
          <Circle cx={width * 0.5} cy={height * 0.45} r={88} color={colors.violet} opacity={0.28} />
          <Circle cx={width * 0.38} cy={height * 0.62} r={54} color={colors.cyan} opacity={0.25} />
        </Group>
        <SlotHost name="upload.arOverlay" props={{ arEffectId, width, height }} />
      </Canvas>
      <View style={styles.badge}>
        <Text style={type.caption}>
          {mediaUri ? 'Clip selected · Skia Preview' : 'Studio Preview Canvas'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.bgElevated,
  },
  badge: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(5,6,10,0.72)',
  },
});
