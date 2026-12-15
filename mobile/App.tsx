import React, { useEffect, useMemo, useState } from 'react';
import { Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { api, colors, NavBar, realtime, SessionProvider, SystemStatusBar, useSession, type TabKey } from './src/core';
import { ModuleLab } from './src/core/dev/ModuleLab';
import { bootMobileModules } from './src/modules/registry';

const Stack = createNativeStackNavigator();

const MainTabsShell: React.FC<{ navigation: any; tabScreens: Record<string, React.ComponentType<any>> }> = ({
  navigation,
  tabScreens,
}) => {
  const { session, mockMode } = useSession();
  const [activeTab, setActiveTab] = useState<TabKey>('Home');
  const [unreadInbox, setUnreadInbox] = useState(0);

  useEffect(() => {
    if (!session?.accessToken || mockMode) {
      setUnreadInbox(mockMode ? 2 : 0);
      return undefined;
    }

    realtime.connect(session.accessToken);

    const refreshUnread = () => {
      api
        .get('/chat/unread-count')
        .then((r) => setUnreadInbox(Number(r?.count ?? r?.unread ?? 0)))
        .catch(() => undefined);
    };
    refreshUnread();

    api
      .post('/notifications/devices', {
        token: `qictok-${Platform.OS}-${session.user.id}`,
        platform: Platform.OS === 'ios' ? 'apns' : 'fcm',
      })
      .catch(() => undefined);

    const offMsg = realtime.on('message:new', refreshUnread);
    const offRead = realtime.on('message:read', refreshUnread);
    const offNotif = realtime.on('notification:new', async (evt) => {
      const n = evt?.notification;
      if (!n) return;
      if (Platform.OS === 'android') {
        await notifee
          .createChannel({ id: 'messages', name: 'Messages & Activity', importance: AndroidImportance.HIGH })
          .catch(() => undefined);
      }
      await notifee
        .displayNotification({
          title: n.title || 'QICTOK',
          body: n.body || 'New activity',
          android: { channelId: 'messages' },
        })
        .catch(() => undefined);
    });
    const offCall = realtime.on('call:incoming', (evt) => {
      if (evt?.call?.id) {
        navigation.navigate('Call', {
          callId: evt.call.id,
          calleeId: evt.caller?.id,
          peerName: evt.caller?.displayName ?? 'Caller',
          peerHandle: evt.caller?.handle ?? 'user',
          type: evt.call.type ?? 'voice',
          outgoing: false,
        });
      }
    });

    return () => {
      offMsg();
      offRead();
      offNotif();
      offCall();
      realtime.disconnect();
    };
  }, [session?.accessToken, session?.user.id, mockMode, navigation]);

  const ActiveComp = tabScreens[activeTab] ?? tabScreens.Home;

  return (
    <View style={styles.shell}>
      <View style={{ flex: 1 }}>
        {ActiveComp ? (
          <ActiveComp navigation={navigation} />
        ) : (
          <View style={styles.missing}>
            <Text style={{ color: colors.textDim }}>Module for tab "{activeTab}" is disabled.</Text>
          </View>
        )}
      </View>
      <View style={styles.navWrap}>
        <NavBar active={activeTab} onSelect={setActiveTab} unreadInbox={unreadInbox} />
      </View>
    </View>
  );
};

export default function App() {
  const activeModules = useMemo(() => bootMobileModules(), []);
  const enabledIds = useMemo(() => activeModules.map((m) => m.id), [activeModules]);

  const screens = useMemo(() => activeModules.flatMap((m) => m.screens ?? []), [activeModules]);
  const tabScreens = useMemo(() => {
    const map: Record<string, React.ComponentType<any>> = {};
    for (const m of activeModules) {
      if (m.tab && m.screens?.[0]) {
        map[m.tab] = m.screens[0].component;
      }
    }
    return map;
  }, [activeModules]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <SessionProvider>
          <NavigationContainer>
            <Stack.Navigator
              initialRouteName="Splash"
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.bg },
                animation: 'fade',
              }}
            >
              <Stack.Screen name="MainTabs">
                {(props) => <MainTabsShell {...props} tabScreens={tabScreens} />}
              </Stack.Screen>
              {screens.map((s) => (
                <Stack.Screen key={s.name} name={s.name} component={s.component} />
              ))}
              <Stack.Screen name="ModuleLab">
                {({ navigation }) => (
                  <ModuleLab onBack={() => navigation.goBack()} enabledIds={enabledIds} />
                )}
              </Stack.Screen>
            </Stack.Navigator>
          </NavigationContainer>
        </SessionProvider>
        <SystemStatusBar />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: colors.bg },
  navWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
