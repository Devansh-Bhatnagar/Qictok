import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, gradients } from '../theme';
import {
  NavHomeIcon,
  NavInboxIcon,
  NavProfileIcon,
  NavReelsIcon,
  NavSearchIcon,
} from '../ui/ProfileIcons';
import { TABS, type TabKey } from './tabs';

interface NavBarProps {
  active: TabKey;
  onSelect: (tab: TabKey) => void;
  unreadInbox?: number;
}

export const NavBar: React.FC<NavBarProps> = ({ active, onSelect, unreadInbox = 0 }) => {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 6);

  const renderIcon = (key: TabKey, isActive: boolean) => {
    const strokeColor = isActive ? colors.cyan : colors.textDim;
    switch (key) {
      case 'Home':
        return <NavHomeIcon color={strokeColor} size={24} active={isActive} />;
      case 'VoiceSearch':
        return <NavSearchIcon color={strokeColor} size={23} active={isActive} />;
      case 'CreatorUpload':
        return <NavReelsIcon color={strokeColor} size={23} active={isActive} />;
      case 'Inbox':
        return <NavInboxIcon color={strokeColor} size={23} active={isActive} />;
      case 'Profile':
        return <NavProfileIcon color={strokeColor} size={24} active={isActive} />;
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[
          'rgba(92, 225, 255, 0.22)',
          'rgba(155, 123, 255, 0.18)',
          'rgba(255, 122, 198, 0.16)',
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topDivider}
      />
      <LinearGradient
        colors={['rgba(11, 13, 22, 0.96)', '#05060A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.bar, { paddingBottom: bottomPad, height: 52 + bottomPad }]}
      >
        {TABS.map((t) => {
          const isActive = active === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => onSelect(t.key)}
              style={styles.tabBtn}
              accessibilityRole="button"
              accessibilityLabel={t.key === 'CreatorUpload' ? 'Create clip' : t.label}
            >
              <View style={styles.iconWrap}>
                {renderIcon(t.key, isActive)}
                {t.key === 'Inbox' && unreadInbox > 0 ? (
                  <LinearGradient
                    colors={gradients.badge}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.badge}
                  >
                    <Text style={styles.badgeText}>{unreadInbox > 9 ? '9+' : unreadInbox}</Text>
                  </LinearGradient>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: colors.bg,
  },
  topDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
  },
  tabBtn: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    position: 'relative',
    width: 34,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -6,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  badgeText: {
    color: colors.text,
    fontSize: 9.5,
    fontWeight: '800',
  },
});
