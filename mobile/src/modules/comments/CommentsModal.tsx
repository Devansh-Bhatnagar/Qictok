import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  api,
  Avatar,
  colors,
  CommentIcon,
  gradients,
  HeartIcon,
  radius,
  SendArrowIcon,
  spacing,
  triggerHaptic,
  type,
  useSession,
} from '../../core';

function formatRelative(ts?: string): string {
  if (!ts) return 'now';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
  if (diffSec < 60) return 'now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export const CommentsModal: React.FC<{
  selectedOverlay: any;
  clearOverlay: () => void;
  onCommentAdded?: (postId: string) => void;
}> = ({ selectedOverlay, clearOverlay, onCommentAdded }) => {
  const insets = useSafeAreaInsets();
  const { session, mockMode } = useSession();
  const visible = selectedOverlay?._trigger === 'comments';
  const postId = selectedOverlay?.id;
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const [comments, setComments] = useState<any[]>(
    mockMode
      ? [
          {
            id: 'c1',
            handle: 'ananya',
            displayName: 'Ananya Rao',
            body: 'The lighting here is unreal!',
            createdAt: new Date(Date.now() - 12 * 60_000).toISOString(),
            likes: 14,
          },
          {
            id: 'c2',
            handle: 'maya.eats',
            displayName: 'Maya',
            body: 'Adding this spot to my weekend list 🔥',
            createdAt: new Date(Date.now() - 3 * 60_000).toISOString(),
            likes: 5,
          },
        ]
      : [],
  );
  const [loading, setLoading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [draft, setDraft] = useState('');
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!visible || !postId || mockMode) return;
    setLoading(true);
    api
      .get(`/posts/${postId}/comments`)
      .then((r) => setComments(r.items ?? []))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [visible, postId, mockMode]);

  if (!visible) return null;

  const submit = async () => {
    const text = draft.trim();
    if (!text || posting) return;
    setDraft('');
    triggerHaptic('impactLight');

    const myHandle = session?.user?.handle || 'you';
    const myName = session?.user?.displayName || 'You';
    const myAvatar = session?.user?.avatarUrl ?? null;

    if (mockMode) {
      setComments((prev) => [
        {
          id: String(Date.now()),
          handle: myHandle,
          displayName: myName,
          avatarUrl: myAvatar,
          body: text,
          createdAt: new Date().toISOString(),
          likes: 0,
        },
        ...prev,
      ]);
      onCommentAdded?.(postId);
      return;
    }

    setPosting(true);
    try {
      const created = await api.post(`/posts/${postId}/comments`, { body: text });
      if (created) {
        setComments((prev) => [
          {
            ...created,
            handle: myHandle,
            displayName: myName,
            avatarUrl: myAvatar,
            likes: 0,
          },
          ...prev,
        ]);
        onCommentAdded?.(postId);
      }
    } catch {
      setDraft(text);
    } finally {
      setPosting(false);
    }
  };

  const toggleCommentLike = (id: string) => {
    triggerHaptic('selection');
    setLikedComments((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const startReply = (handle: string) => {
    setDraft(`@${handle} `);
    inputRef.current?.focus();
  };

  const canSend = draft.trim().length > 0 && !posting;

  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={clearOverlay}>
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={clearOverlay} />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetWrap}
        >
          <View style={styles.sheet}>
            {/* Drag handle pill */}
            <View style={styles.handleBar} />

            {/* Sheet Header */}
            <View style={styles.header}>
              <View style={{ width: 32 }} />
              <Text style={styles.headerTitle}>
                Comments{comments.length > 0 ? ` (${comments.length})` : ''}
              </Text>
              <TouchableOpacity onPress={clearOverlay} hitSlop={10} style={styles.closeBtn}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Comment Stream */}
            {loading && comments.length === 0 ? (
              <View style={styles.emptyBox}>
                <ActivityIndicator color={colors.cyan} />
              </View>
            ) : (
              <FlatList
                data={comments}
                keyExtractor={(c) => c.id}
                style={styles.list}
                contentContainerStyle={comments.length === 0 ? styles.emptyContent : styles.listContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <View style={styles.emptyBox}>
                    <CommentIcon color={colors.textFaint} size={34} />
                    <Text style={[type.subtitle, { marginTop: spacing.sm }]}>No comments yet</Text>
                    <Text style={[type.caption, { marginTop: 4 }]}>
                      Start the conversation on this clip.
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const isLiked = Boolean(likedComments[item.id]);
                  const likeTotal = Number(item.likes ?? 0) + (isLiked ? 1 : 0);
                  return (
                    <View style={styles.row}>
                      <Avatar
                        name={item.displayName || item.handle || 'U'}
                        uri={item.avatarUrl}
                        size={36}
                      />
                      <View style={styles.rowBody}>
                        <View style={styles.metaLine}>
                          <Text style={styles.handleText}>@{item.handle}</Text>
                          <Text style={styles.timeText}>{formatRelative(item.createdAt)}</Text>
                        </View>
                        <Text style={styles.commentText}>{item.body}</Text>
                        <TouchableOpacity onPress={() => startReply(item.handle)} hitSlop={6}>
                          <Text style={styles.replyBtn}>Reply</Text>
                        </TouchableOpacity>
                      </View>
                      <TouchableOpacity
                        onPress={() => toggleCommentLike(item.id)}
                        hitSlop={8}
                        style={styles.commentLikeCol}
                      >
                        <HeartIcon
                          color={isLiked ? '#FF4D88' : colors.textFaint}
                          size={16}
                          active={isLiked}
                        />
                        {likeTotal > 0 ? (
                          <Text style={[styles.commentLikeCount, isLiked && { color: '#FF4D88' }]}>
                            {likeTotal}
                          </Text>
                        ) : null}
                      </TouchableOpacity>
                    </View>
                  );
                }}
              />
            )}

            {/* Pinned Composer Footer */}
            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
              <Avatar
                name={session?.user?.displayName || 'You'}
                uri={session?.user?.avatarUrl}
                size={34}
              />
              <View style={styles.inputWrap}>
                <TextInput
                  ref={inputRef}
                  value={draft}
                  onChangeText={setDraft}
                  placeholder="Add a comment..."
                  placeholderTextColor={colors.textFaint}
                  onSubmitEditing={submit}
                  returnKeyType="send"
                  style={styles.input}
                />
                <TouchableOpacity onPress={submit} disabled={!canSend} activeOpacity={0.85}>
                  {canSend ? (
                    <LinearGradient
                      colors={gradients.cta}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.sendCircle}
                    >
                      <SendArrowIcon color={colors.bg} size={17} />
                    </LinearGradient>
                  ) : (
                    <View style={[styles.sendCircle, styles.sendDisabled]}>
                      <SendArrowIcon color={colors.textFaint} size={17} />
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 6, 10, 0.58)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheetWrap: {
    height: '70%',
  },
  sheet: {
    flex: 1,
    backgroundColor: '#0A0D16',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.10)',
  },
  headerTitle: {
    color: colors.text,
    fontSize: 15.5,
    fontWeight: '700',
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: colors.textDim,
    fontSize: 16,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingVertical: spacing.xs,
  },
  emptyContent: {
    flex: 1,
    justifyContent: 'center',
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
  },
  rowBody: {
    flex: 1,
    marginHorizontal: 11,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  handleText: {
    color: colors.text,
    fontSize: 12.5,
    fontWeight: '700',
  },
  timeText: {
    color: colors.textFaint,
    fontSize: 11.5,
  },
  commentText: {
    color: '#E6EAF7',
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 2,
  },
  replyBtn: {
    color: colors.textDim,
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 5,
  },
  commentLikeCol: {
    alignItems: 'center',
    width: 30,
    paddingTop: 6,
  },
  commentLikeCount: {
    color: colors.textFaint,
    fontSize: 10.5,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    backgroundColor: '#0C101C',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingLeft: 14,
    paddingRight: 4,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  sendCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
});
