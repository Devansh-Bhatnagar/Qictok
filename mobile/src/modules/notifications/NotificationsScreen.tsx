import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { api, colors, GlassCard, radius, Screen, spacing, type, useSession } from '../../core';
import { MOCK_NOTIFICATIONS } from '../../core/mock/media';

async function ensureNotifeeChannels() {
  if (Platform.OS === 'android') {
    await notifee.createChannel({
      id: 'messages',
      name: 'Messages & Activity',
      importance: AndroidImportance.HIGH,
    });
    await notifee.createChannel({
      id: 'calls',
      name: 'Incoming Calls',
      importance: AndroidImportance.HIGH,
    });
  }
}

export const NotificationsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { mockMode } = useSession();
  const [items, setItems] = useState<any[]>(mockMode ? MOCK_NOTIFICATIONS : []);

  const load = useCallback(async () => {
    if (mockMode) {
      setItems(MOCK_NOTIFICATIONS);
      return;
    }
    const res = await api.get('/notifications').catch(() => null);
    if (res?.items) setItems(res.items);
  }, [mockMode]);

  useEffect(() => {
    load();
    ensureNotifeeChannels().catch(() => undefined);
  }, [load]);

  const markAllRead = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, readAt: x.readAt || new Date().toISOString() })));
    if (!mockMode) {
      await api.post('/notifications/read', {}).catch(() => undefined);
    }
  };

  const triggerTestLocalPush = async () => {
    await ensureNotifeeChannels();
    await notifee.requestPermission().catch(() => undefined);
    await notifee.displayNotification({
      title: 'QICTOK',
      body: 'Ananya Rao reacted ❤️ to your mountain sunrise clip',
      android: { channelId: 'messages' },
    });
  };

  return (
    <Screen>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={type.body}>← Back</Text>
        </TouchableOpacity>
        <Text style={type.title}>Activity</Text>
        <TouchableOpacity onPress={markAllRead}>
          <Text style={[type.caption, { color: colors.cyan }]}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={triggerTestLocalPush} style={styles.testBtn}>
        <Text style={type.chip}>Send Local Push Preview (Notifee)</Text>
      </TouchableOpacity>

      <FlatList
        data={items}
        keyExtractor={(x) => x.id}
        renderItem={({ item }) => (
          <GlassCard style={[styles.card, !item.readAt && styles.unread]}>
            <View style={styles.row}>
              <Text style={type.subtitle}>{item.title}</Text>
              {!item.readAt ? <View style={styles.dot} /> : null}
            </View>
            <Text style={[type.body, { color: colors.textDim, marginTop: 4 }]}>{item.body}</Text>
          </GlassCard>
        )}
        ListEmptyComponent={<Text style={type.caption}>All caught up.</Text>}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  testBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    marginBottom: spacing.md,
  },
  card: { marginBottom: spacing.sm },
  unread: { borderColor: colors.cyan },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.cyan },
});
