import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  api,
  colors,
  friendlyError,
  GlassCard,
  radius,
  realtime,
  Screen,
  setScreenCaptureProtection,
  spacing,
  subscribeScreenCapture,
  triggerHaptic,
  type,
  useSession,
} from '../../core';
import { voiceRecorder } from './services/voice';

export const ChatThreadScreen: React.FC<{ navigation: any; route: any }> = ({
  navigation,
  route,
}) => {
  const { session, mockMode } = useSession();
  const {
    conversationId: initialCid,
    peerId,
    peerName = 'Chat',
    peerHandle = 'user',
    autoDeleteSeconds: initialTimer = null,
  } = route?.params ?? {};

  const [cid, setCid] = useState<string | null>(initialCid ?? null);
  const [messages, setMessages] = useState<any[]>(
    mockMode
      ? [
          {
            id: 'm-init-1',
            senderId: peerId,
            type: 'text',
            body: 'Hey! Love your latest sunrise clip.',
            createdAt: new Date(Date.now() - 120_000).toISOString(),
          },
        ]
      : [],
  );
  const [draft, setDraft] = useState('');
  const [timerSec, setTimerSec] = useState<number | null>(initialTimer);
  const [recording, setRecording] = useState(false);
  const [captureAlert, setCaptureAlert] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Enable Android FLAG_SECURE + subscribe to screenshot/recording detection
  useEffect(() => {
    setScreenCaptureProtection(true);
    const unsub = subscribeScreenCapture((evt) => {
      setCaptureAlert(
        evt.kind === 'recording' ? 'Screen recording detected!' : 'Screenshot detected!',
      );
      setTimeout(() => setCaptureAlert(null), 4000);
    });
    return () => {
      unsub();
      setScreenCaptureProtection(false);
      voiceRecorder.stopPlayback();
    };
  }, []);

  const ensureConversationAndLoad = useCallback(async () => {
    if (mockMode) return;
    let activeCid = cid;
    if (!activeCid && peerId) {
      const created = await api.post('/chat/conversations', { userId: peerId }).catch(() => null);
      if (created?.id) {
        activeCid = created.id;
        setCid(created.id);
      }
    }
    if (activeCid) {
      const res = await api.get(`/chat/conversations/${activeCid}/messages`).catch(() => null);
      if (res?.items) setMessages(res.items);
      await api.post(`/chat/conversations/${activeCid}/read`, {}).catch(() => undefined);
    }
  }, [cid, peerId, mockMode]);

  useEffect(() => {
    ensureConversationAndLoad();
  }, [ensureConversationAndLoad]);

  useEffect(() => {
    const offNew = realtime.on('message:new', (evt) => {
      if (evt.conversationId === cid && evt.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === evt.message.id) ? prev : [...prev, evt.message],
        );
      }
    });
    const offExpired = realtime.on('message:expired', (evt) => {
      if (evt.conversationId === cid && Array.isArray(evt.messageIds)) {
        const drop = new Set(evt.messageIds);
        setMessages((prev) => prev.filter((m) => !drop.has(m.id)));
      }
    });
    return () => {
      offNew();
      offExpired();
    };
  }, [cid]);

  const sendText = async () => {
    const body = draft.trim();
    if (!body) return;
    setDraft('');
    setError(null);
    triggerHaptic('selection');

    if (mockMode || !cid) {
      setMessages((prev) => [
        ...prev,
        {
          id: `local-${Date.now()}`,
          senderId: session?.user.id ?? 'me',
          type: 'text',
          body,
          expiresAt: timerSec ? new Date(Date.now() + timerSec * 1000).toISOString() : null,
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }

    try {
      const created = await api.post(`/chat/conversations/${cid}/messages`, {
        type: 'text',
        body,
      });
      setMessages((prev) => [...prev, created]);
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  const toggleVoiceNote = async () => {
    if (!recording) {
      setRecording(true);
      await voiceRecorder.startRecording();
      return;
    }
    const recorded = await voiceRecorder.stopRecording();
    setRecording(false);
    if (!recorded) return;

    if (mockMode || !cid) {
      setMessages((prev) => [
        ...prev,
        {
          id: `voice-${Date.now()}`,
          senderId: session?.user.id ?? 'me',
          type: 'voice',
          body: `Voice note (${Math.round(recorded.durationMs / 1000)}s)`,
          durationMs: recorded.durationMs,
          mediaUrl: recorded.path,
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }

    try {
      const up = await api.post('/chat/voice/upload-url', {
        durationMs: recorded.durationMs,
        contentType: 'audio/mp4',
      });
      const created = await api.post(`/chat/conversations/${cid}/messages`, {
        type: 'voice',
        body: `Voice note (${Math.round(recorded.durationMs / 1000)}s)`,
        mediaUrl: up.publicUrl,
        durationMs: recorded.durationMs,
      });
      setMessages((prev) => [...prev, created]);
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  const cycleTimer = async () => {
    const next = timerSec === null ? 3600 : timerSec === 3600 ? 86400 : null;
    setTimerSec(next);
    if (!mockMode && cid) {
      await api.patch(`/chat/conversations/${cid}`, { autoDeleteSeconds: next }).catch(() => undefined);
    }
  };

  const handleSafetyMenu = () => {
    Alert.alert(`@${peerHandle}`, 'Safety options', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Report',
        onPress: async () => {
          if (!mockMode) {
            await api.post('/chat/reports', { targetUserId: peerId, reason: 'User report from chat' }).catch(() => undefined);
          }
          Alert.alert('Reported', 'Thank you. Our safety team will review this thread.');
        },
      },
      {
        text: 'Block User',
        style: 'destructive',
        onPress: async () => {
          if (!mockMode && peerId) {
            await api.post('/chat/blocks', { userId: peerId }).catch(() => undefined);
          }
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={type.body}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: spacing.sm }}>
          <Text style={type.subtitle}>{peerName}</Text>
          <Text style={type.caption}>
            @{peerHandle} · {timerSec ? `Disappearing ${timerSec / 3600}h` : 'Protected Shield On'}
          </Text>
        </View>
        <TouchableOpacity onPress={cycleTimer} style={styles.iconBtn}>
          <Text style={type.chip}>⏱</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() =>
            navigation.navigate('Call', {
              calleeId: peerId,
              conversationId: cid,
              peerName,
              peerHandle,
              type: 'voice',
              outgoing: true,
            })
          }
          style={styles.iconBtn}
        >
          <Text style={type.chip}>☎</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() =>
            navigation.navigate('Call', {
              calleeId: peerId,
              conversationId: cid,
              peerName,
              peerHandle,
              type: 'video',
              outgoing: true,
            })
          }
          style={styles.iconBtn}
        >
          <Text style={type.chip}>📹</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSafetyMenu} style={styles.iconBtn}>
          <Text style={type.chip}>⋮</Text>
        </TouchableOpacity>
      </View>

      {captureAlert ? (
        <View style={styles.alertBanner}>
          <Text style={{ color: colors.bg, fontWeight: '700' }}>{captureAlert}</Text>
        </View>
      ) : null}
      {error ? <Text style={[type.caption, { color: colors.danger }]}>{error}</Text> : null}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ paddingVertical: spacing.md, gap: spacing.sm }}
          renderItem={({ item }) => {
            const mine = item.senderId === session?.user.id || item.senderId === 'me';
            return (
              <GlassCard
                style={[styles.bubble, mine ? styles.bubbleMine : styles.bubblePeer]}
              >
                {item.type === 'voice' ? (
                  <TouchableOpacity
                    onPress={() => item.mediaUrl && voiceRecorder.playUrl(item.mediaUrl)}
                  >
                    <Text style={[type.body, { color: colors.cyan }]}>
                      ▶ {item.body || 'Voice message'}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={type.body}>{item.body}</Text>
                )}
                {item.expiresAt ? (
                  <Text style={[type.caption, { fontSize: 10, marginTop: 3 }]}>⏱ disappearing</Text>
                ) : null}
              </GlassCard>
            );
          }}
        />

        <View style={styles.composer}>
          <TouchableOpacity
            onPress={toggleVoiceNote}
            style={[styles.voiceBtn, recording && { backgroundColor: colors.danger }]}
          >
            <Text style={{ color: colors.text }}>{recording ? '■' : '🎤'}</Text>
          </TouchableOpacity>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={recording ? 'Recording voice note...' : 'Message...'}
            placeholderTextColor={colors.textFaint}
            onSubmitEditing={sendText}
            style={styles.input}
          />
          <TouchableOpacity onPress={sendText} style={styles.sendBtn}>
            <Text style={{ color: colors.bg, fontWeight: '700' }}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBanner: {
    backgroundColor: colors.warm,
    borderRadius: radius.md,
    padding: spacing.sm,
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  bubble: { maxWidth: '82%', padding: spacing.md },
  bubbleMine: { alignSelf: 'flex-end', borderColor: colors.cyan },
  bubblePeer: { alignSelf: 'flex-start' },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  voiceBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    paddingHorizontal: spacing.md,
    color: colors.text,
  },
  sendBtn: {
    height: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
