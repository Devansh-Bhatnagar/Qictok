import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import {
  api,
  Avatar,
  Chip,
  colors,
  GlassCard,
  gradients,
  radius,
  realtime,
  Screen,
  spacing,
  type,
  useSession,
} from '../../core';
import { MOCK_CONVERSATIONS, MOCK_CREATORS } from '../../core/mock/media';

export const InboxScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { mockMode } = useSession();
  const [filter, setFilter] = useState<'active' | 'requests'>('active');
  const [conversations, setConversations] = useState<any[]>(mockMode ? MOCK_CONVERSATIONS : []);
  const [contacts, setContacts] = useState<any[]>(mockMode ? MOCK_CREATORS : []);
  const [newChatOpen, setNewChatOpen] = useState(false);

  const load = useCallback(async () => {
    if (mockMode) {
      setConversations(MOCK_CONVERSATIONS);
      setContacts(MOCK_CREATORS);
      return;
    }
    const [convRes, followingRes] = await Promise.all([
      api.get(`/chat/conversations?filter=${filter}`).catch(() => null),
      api.get('/follows/following').catch(() => null),
    ]);
    if (convRes?.items) setConversations(convRes.items);
    if (followingRes?.items) setContacts(followingRes.items);
  }, [mockMode, filter]);

  useEffect(() => {
    load();
    if (mockMode) return undefined;
    return realtime.on('message:new', () => {
      load();
    });
  }, [load, mockMode]);

  const visible = mockMode
    ? conversations.filter((c) => (filter === 'requests' ? c.memberStatus === 'request' : c.memberStatus === 'active'))
    : conversations;

  const acceptReq = async (cid: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === cid ? { ...c, memberStatus: 'active' } : c)),
    );
    if (!mockMode) {
      await api.post(`/chat/conversations/${cid}/accept`, {}).catch(() => undefined);
    }
  };

  const declineReq = async (cid: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== cid));
    if (!mockMode) {
      await api.post(`/chat/conversations/${cid}/decline`, {}).catch(() => undefined);
    }
  };

  const startNewChat = async (creator: any) => {
    setNewChatOpen(false);
    let cid = `conv-${creator.id}`;
    if (!mockMode) {
      const res = await api.post('/chat/conversations', { userId: creator.id }).catch(() => null);
      if (res?.id) cid = res.id;
    }
    navigation.navigate('ChatThread', {
      conversationId: cid,
      peerId: creator.id,
      peerName: creator.displayName,
      peerHandle: creator.handle,
    });
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={type.wordmark}>M E S S A G E S</Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('CallsHistory')}
            style={styles.pillBtn}
          >
            <Text style={type.chip}>☎ Calls</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setNewChatOpen(true)} activeOpacity={0.9}>
            <LinearGradient colors={gradients.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.newPillBtn}>
              <Text style={[type.chip, { color: colors.bg }]}>+ New</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabs}>
        <Chip label="Primary" active={filter === 'active'} onPress={() => setFilter('active')} />
        <Chip
          label="Requests"
          active={filter === 'requests'}
          onPress={() => setFilter('requests')}
        />
      </View>

      <FlatList
        data={visible}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingBottom: 108 }}
        renderItem={({ item }) => (
          <Swipeable
            renderRightActions={() => (
              <TouchableOpacity
                onPress={() => declineReq(item.id)}
                style={styles.swipeArchive}
              >
                <Text style={{ color: colors.text, fontWeight: '700' }}>Hide</Text>
              </TouchableOpacity>
            )}
          >
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('ChatThread', {
                  conversationId: item.id,
                  peerId: item.peerId,
                  peerName: item.peerName,
                  peerHandle: item.peerHandle,
                  autoDeleteSeconds: item.autoDeleteSeconds,
                })
              }
            >
              <View style={styles.rowCardWrap}>
                <GlassCard style={styles.rowCard}>
                  <View style={styles.row}>
                  <Avatar name={item.peerName || 'User'} size={48} ring={item.unreadCount > 0} />
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <View style={styles.nameRow}>
                      <Text style={type.subtitle}>{item.peerName}</Text>
                      {item.autoDeleteSeconds ? (
                        <Text style={[type.caption, { color: colors.cyan }]}>⏱ 24h</Text>
                      ) : null}
                    </View>
                    <Text numberOfLines={1} style={type.caption}>
                      {item.lastMessage || `@${item.peerHandle}`}
                    </Text>
                  </View>
                  {item.unreadCount > 0 ? (
                    <LinearGradient colors={gradients.badge} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{item.unreadCount}</Text>
                    </LinearGradient>
                  ) : null}
                </View>

                {filter === 'requests' ? (
                  <View style={styles.reqActions}>
                    <TouchableOpacity onPress={() => acceptReq(item.id)} activeOpacity={0.9} style={{ flex: 1 }}>
                      <LinearGradient colors={gradients.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.acceptBtn}>
                        <Text style={{ color: colors.bg, fontWeight: '800' }}>Accept</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => declineReq(item.id)} style={styles.declineBtn}>
                      <Text style={type.caption}>Decline</Text>
                    </TouchableOpacity>
                  </View>
                  ) : null}
                </GlassCard>
              </View>
            </TouchableOpacity>
          </Swipeable>
        )}
        ListEmptyComponent={
          <Text style={[type.caption, { marginTop: spacing.xl, textAlign: 'center' }]}>
            No {filter === 'requests' ? 'pending message requests' : 'conversations'} yet.
          </Text>
        }
      />

      <Modal visible={newChatOpen} transparent animationType="fade">
        <Pressable style={styles.modalBg} onPress={() => setNewChatOpen(false)}>
          <GlassCard strong style={{ width: '90%' }}>
            <Text style={[type.subtitle, { marginBottom: spacing.md }]}>Start Conversation</Text>
            {contacts.map((c) => (
              <TouchableOpacity
                key={c.id}
                onPress={() => startNewChat(c)}
                style={styles.creatorPick}
              >
                <Avatar name={c.displayName} size={38} />
                <View style={{ marginLeft: spacing.md }}>
                  <Text style={type.body}>{c.displayName}</Text>
                  <Text style={type.caption}>@{c.handle}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </GlassCard>
        </Pressable>
      </Modal>
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  pillBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  newPillBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  tabs: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  rowCardWrap: {
    marginBottom: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.bgElevated,
  },
  rowCard: {},
  row: { flexDirection: 'row', alignItems: 'center' },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: { color: colors.text, fontWeight: '800', fontSize: 11 },
  reqActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  acceptBtn: {
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtn: {
    flex: 1,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swipeArchive: {
    backgroundColor: colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
    width: 74,
    marginBottom: spacing.sm,
    borderRadius: radius.lg,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  creatorPick: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
});
