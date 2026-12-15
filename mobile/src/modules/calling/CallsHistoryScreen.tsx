import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { api, Avatar, colors, GlassCard, Screen, spacing, type, useSession } from '../../core';
import { MOCK_CALL_HISTORY } from '../../core/mock/media';

export const CallsHistoryScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { mockMode } = useSession();
  const [items, setItems] = useState<any[]>(mockMode ? MOCK_CALL_HISTORY : []);

  const load = useCallback(async () => {
    if (mockMode) {
      setItems(MOCK_CALL_HISTORY);
      return;
    }
    const res = await api.get('/calls').catch(() => null);
    if (res?.items) setItems(res.items);
  }, [mockMode]);

  useEffect(() => {
    load();
  }, [load]);

  const removeItem = async (id: string) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
    if (!mockMode) {
      await api.del(`/calls/${id}`).catch(() => undefined);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={type.body}>← Back</Text>
        </TouchableOpacity>
        <Text style={type.title}>Calls</Text>
        <TouchableOpacity
          onPress={async () => {
            setItems([]);
            if (!mockMode) await api.del('/calls').catch(() => undefined);
          }}
        >
          <Text style={[type.caption, { color: colors.danger }]}>Clear</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => (
          <GlassCard style={styles.card}>
            <View style={styles.row}>
              <Avatar name={item.peerName || 'User'} size={44} />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={type.subtitle}>{item.peerName}</Text>
                <Text
                  style={[
                    type.caption,
                    item.status === 'missed' && { color: colors.danger },
                  ]}
                >
                  {item.direction} {item.type} · {item.status}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('Call', {
                    calleeId: item.peerId || item.calleeId,
                    peerName: item.peerName,
                    peerHandle: item.peerHandle,
                    type: item.type,
                    outgoing: true,
                  })
                }
                style={styles.callBtn}
              >
                <Text style={{ color: colors.bg, fontWeight: '700' }}>
                  {item.type === 'video' ? '📹' : '☎'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => removeItem(item.id)}
                style={styles.delBtn}
              >
                <Text style={type.caption}>✕</Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        )}
        ListEmptyComponent={
          <Text style={[type.caption, { textAlign: 'center', marginTop: spacing.xl }]}>
            No call history yet.
          </Text>
        }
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
  card: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
  callBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  delBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
