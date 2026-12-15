import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import {
  api,
  Avatar,
  colors,
  friendlyError,
  GlassCard,
  GradientButton,
  gradients,
  radius,
  spacing,
  triggerHaptic,
  type,
  useSession,
} from '../../core';
import { MOCK_STORIES } from '../../core/mock/media';

const DEFAULT_STORY_CLIP =
  'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4';

export const StoriesStrip: React.FC<{ navigate: (name: string, params?: any) => void }> = ({
  navigate,
}) => {
  const { session, mockMode } = useSession();
  const [rings, setRings] = useState<any[]>(mockMode ? MOCK_STORIES : []);
  const [composeOpen, setComposeOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaKind, setMediaKind] = useState<'video' | 'image'>('video');
  const [mediaType, setMediaType] = useState('video/mp4');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const loadStories = useCallback(async () => {
    if (mockMode) {
      setRings(MOCK_STORIES);
      return;
    }
    try {
      const r = await api.get('/stories');
      if (Array.isArray(r.rings)) setRings(r.rings);
    } catch {
      // Keep existing state on transient error without falling back to fake mock data
    }
  }, [mockMode]);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  const myStory = rings.find((r) => r.isMine);
  const otherRings = rings.filter((r) => !r.isMine);
  const myName = myStory?.displayName || session?.user?.displayName || 'You';
  const myHandle = myStory?.handle || session?.user?.handle || 'you';
  const myAvatar = myStory ? myStory.avatarUrl : session?.user?.avatarUrl;

  const pickMedia = async (fromCamera: boolean) => {
    setErr(null);
    const res = fromCamera
      ? await launchCamera({ mediaType: 'mixed', videoQuality: 'high' })
      : await launchImageLibrary({ mediaType: 'mixed', videoQuality: 'high' });
    const asset = res.assets?.[0];
    if (asset?.uri) {
      const isImg = Boolean(asset.type?.startsWith('image'));
      setMediaUri(asset.uri);
      setMediaKind(isImg ? 'image' : 'video');
      setMediaType(asset.type || (isImg ? 'image/jpeg' : 'video/mp4'));
    }
  };

  const publishStatus = async () => {
    setErr(null);
    setBusy(true);
    const cleanCaption = caption.trim() || 'Right now on QICTOK';
    try {
      if (mockMode) {
        await new Promise<void>((r) => setTimeout(r, 400));
        const localStory = {
          storyId: `local-${Date.now()}`,
          authorId: session?.user?.id || 'me',
          handle: myHandle,
          displayName: myName,
          avatarUrl: myAvatar,
          caption: cleanCaption,
          mediaUrl: mediaUri || DEFAULT_STORY_CLIP,
          mediaKind,
          seen: false,
          isMine: true,
        };
        setRings((prev) => [localStory, ...prev.filter((r) => !r.isMine)]);
        triggerHaptic('notificationSuccess');
        setComposeOpen(false);
        setCaption('');
        setMediaUri(null);
        return;
      }

      let mediaUrl = DEFAULT_STORY_CLIP;
      if (mediaUri) {
        const target = await api.post('/media/upload-url', {
          contentType: mediaType,
          kind: mediaKind,
        });
        if (target.uploadUrl) {
          const blob = await (await fetch(mediaUri)).blob();
          await fetch(target.uploadUrl, {
            method: 'PUT',
            headers: { 'content-type': mediaType },
            body: blob,
          });
          mediaUrl = target.publicUrl || mediaUrl;
        }
      }

      await api.post('/stories', {
        caption: cleanCaption,
        mediaUrl,
        kind: mediaKind,
      });
      triggerHaptic('notificationSuccess');
      setComposeOpen(false);
      setCaption('');
      setMediaUri(null);
      await loadStories();
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
      >
        {/* Always show "Your Status" first like Instagram/WhatsApp status bars */}
        <View style={styles.item}>
          <TouchableOpacity
            onPress={() => {
              triggerHaptic('selection');
              if (myStory) {
                navigate('StoryViewer', { ring: myStory });
              } else {
                setComposeOpen(true);
              }
            }}
            activeOpacity={0.85}
          >
            <View style={styles.myAvatarWrap}>
              <Avatar
                name={myName}
                uri={myAvatar}
                size={48}
                ring={Boolean(myStory)}
                seen={myStory?.seen}
              />
              <TouchableOpacity
                onPress={() => {
                  triggerHaptic('selection');
                  setComposeOpen(true);
                }}
                hitSlop={8}
                style={styles.addBadgeWrap}
              >
                <LinearGradient
                  colors={gradients.cta}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.addBadge}
                >
                  <Text style={styles.addPlus}>+</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
          <Text numberOfLines={1} style={[type.caption, styles.label]}>
            {myStory ? 'Your Status' : 'Add Status'}
          </Text>
        </View>

        {otherRings.map((ring) => (
          <TouchableOpacity
            key={ring.storyId}
            onPress={() => {
              triggerHaptic('selection');
              navigate('StoryViewer', { ring });
            }}
            activeOpacity={0.85}
            style={styles.item}
          >
            <Avatar
              name={ring.displayName}
              uri={ring.avatarUrl}
              size={48}
              ring
              seen={ring.seen}
            />
            <Text numberOfLines={1} style={[type.caption, styles.label]}>
              {ring.displayName.split(' ')[0]}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal
        visible={composeOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setComposeOpen(false)}
      >
        <Pressable style={styles.modalBg} onPress={() => setComposeOpen(false)}>
          <Pressable onPress={() => undefined} style={{ width: '90%' }}>
            <GlassCard strong>
              <View style={styles.modalHeader}>
                <Text style={type.subtitle}>Share Your Status</Text>
                <TouchableOpacity onPress={() => setComposeOpen(false)}>
                  <Text style={[type.caption, { color: colors.textDim }]}>Close</Text>
                </TouchableOpacity>
              </View>

              <Text style={[type.caption, { marginBottom: spacing.sm }]}>
                24-hour status visible in the feed bar
              </Text>

              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder="What's your vibe right now?"
                placeholderTextColor={colors.textFaint}
                style={styles.input}
                maxLength={180}
              />

              <View style={styles.mediaRow}>
                <TouchableOpacity onPress={() => pickMedia(false)} style={styles.mediaBtn}>
                  <Text style={type.chip}>🖼 Gallery</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => pickMedia(true)} style={styles.mediaBtn}>
                  <Text style={type.chip}>📷 Camera</Text>
                </TouchableOpacity>
              </View>

              {mediaUri ? (
                <Text style={[type.caption, { color: colors.cyan, marginBottom: spacing.sm }]}>
                  Selected {mediaKind} ready to upload ✓
                </Text>
              ) : null}

              {err ? (
                <Text style={[type.caption, { color: colors.danger, marginBottom: spacing.sm }]}>
                  {err}
                </Text>
              ) : null}

              <GradientButton
                label="Share Status"
                onPress={publishStatus}
                loading={busy}
              />
            </GlassCard>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  strip: {
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  item: {
    alignItems: 'center',
    width: 64,
  },
  myAvatarWrap: {
    position: 'relative',
  },
  addBadgeWrap: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    borderRadius: 11,
    padding: 1.5,
    backgroundColor: colors.bg,
  },
  addBadge: {
    width: 19,
    height: 19,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlus: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 16,
  },
  label: {
    marginTop: 5,
    fontSize: 11,
    color: colors.text,
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(5, 6, 10, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  input: {
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    paddingHorizontal: spacing.md,
    color: colors.text,
    marginBottom: spacing.md,
  },
  mediaRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  mediaBtn: {
    flex: 1,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
