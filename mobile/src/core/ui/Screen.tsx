import React from 'react';
import { StatusBar, StyleSheet, View, type ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, gradients } from '../theme';

interface ScreenProps {
  children: React.ReactNode;
  edges?: Edge[];
  style?: ViewStyle;
  noPadding?: boolean;
}

export const Screen: React.FC<ScreenProps> = ({
  children,
  edges = ['top', 'bottom'],
  style,
  noPadding = false,
}) => {
  return (
    <LinearGradient
      colors={gradients.surfaceBg}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.root}
    >
      <SafeAreaView style={[styles.safe, style]} edges={edges}>
        <StatusBar barStyle="light-content" />
        <View style={[styles.inner, !noPadding && styles.padded]}>{children}</View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  safe: {
    flex: 1,
  },
  inner: {
    flex: 1,
  },
  padded: {
    paddingHorizontal: 16,
  },
});
