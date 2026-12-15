import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ListViewToken,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  api,
  Avatar,
  BookmarkIcon,
  Chip,
  colors,
  DislikeIcon,
  friendlyError,
  gradients,
  HeartIcon,
  radius,
  RailButton,
  shadows,
  SlotHost,
  spacing,
  triggerHaptic,
  type,
  useSession,
  VideoClip,
  VolumeIcon,
} from '../../core';
import { MOCK_FEED_ITEMS } from '../../core/mock/media';
import { subscribeFeedRerank } from '../curator/curatorClient';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

function formatMetric(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export const FeedScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { mockMode, mood } = useSession();
  const [items, setItems] = useState<any[]>(mockMode ? MOCK_FEED_ITEMS : []);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedPostForOverlay, setSelectedPostForOverlay] = useState<any | null>(null);
  const [feedHeight, setFeedHeight] = useState(SCREEN_H - 96);
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [dislikedMap, setDislikedMap] = useState<Record<string, boolean>>({});
  const [savedMap, setSavedMap] = useState<Record<string, boolean>>({});
  const [countsMap, setCountsMap] = useState<
    Record<string, { likes: number; dislikes: number; comments: number }>
  >({});

  const [burstHeart, setBurstHeart] = useState<{ postId: string; x: number; y: number } | null>(
    null,
  );
  const heartScale = useRef(new Animated.Value(0)).current;
  const heartOpacity = useRef(new Animated.Value(0)).current;
  const lastTapRef = useRef<{ time: number; postId: string | null }>({ time: 0, postId: null });
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadFeed = useCallback(async () => {
    setError(null);
    if (mockMode) {
      setItems(MOCK_FEED_ITEMS);
      return;
    }
    setLoading(true);
    try {
      const hour = new Date().getHours();
      const day = new Date().getDay();
      const res = await api.get(
        `/feed?mood=${mood}&localHour=${hour}&dayOfWeek=${day}&locationType=home&limit=15`,
      );
      setItems(res.items ?? []);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }, [mockMode, mood]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    return subscribeFeedRerank((newItems) => {
      if (newItems.length > 0) {
        setItems(newItems);
        setToast('Feed tuned to your live context');
        setTimeout(() => setToast(null), 2200);
      }
    });
  }, []);

  const handleReact = useCallback(
    async (postId: string, reactionType: string, method = 'tap') => {
      triggerHaptic('impactLight');
      setToast(`${reactionType.toUpperCase()} recorded`);
      setTimeout(() => setToast(null), 1600);
      if (!mockMode) {
        await api
          .post('/reactions', {
            postId,
            type: reactionType,
            source: 'explicit',
            inputMethod: method,
          })
          .catch(() => undefined);
      }
    },
    [mockMode],
  );

  const playHeartBurst = useCallback(
    (postId: string, tapX: number, tapY: number) => {
      const clampedX = Math.max(54, Math.min(SCREEN_W - 54, tapX));
      const clampedY = Math.max(120, Math.min(feedHeight - 120, tapY));
      setBurstHeart({ postId, x: clampedX, y: clampedY });
      heartScale.setValue(0.2);
      heartOpacity.setValue(1);
      Animated.sequence([
        Animated.spring(heartScale, {
          toValue: 1.25,
          friction: 5,
          tension: 180,
          useNativeDriver: true,
        }),
        Animated.timing(heartScale, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.delay(340),
        Animated.parallel([
          Animated.timing(heartScale, {
            toValue: 1.35,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(heartOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => {
        setBurstHeart(null);
      });
    },
    [feedHeight, heartOpacity, heartScale],
  );

  const toggleLike = useCallback(
    (postId: string, forceTrue = false) => {
      const wasLiked = Boolean(likedMap[postId]);
      const wasDisliked = Boolean(dislikedMap[postId]);
      if (forceTrue && wasLiked) return;

      const nextLiked = forceTrue ? true : !wasLiked;
      triggerHaptic(nextLiked ? 'impactLight' : 'selection');
      setLikedMap((prev) => ({ ...prev, [postId]: nextLiked }));
      if (nextLiked && wasDisliked) {
        setDislikedMap((prev) => ({ ...prev, [postId]: false }));
      }
      setCountsMap((prev) => {
        const cur = prev[postId] ?? { likes: 0, dislikes: 0, comments: 0 };
        return {
          ...prev,
          [postId]: {
            ...cur,
            likes: Math.max(0, cur.likes + (nextLiked ? 1 : -1)),
            dislikes:
              nextLiked && wasDisliked ? Math.max(0, cur.dislikes - 1) : cur.dislikes,
          },
        };
      });

      if (nextLiked && !mockMode) {
        api
          .post('/reactions', {
            postId,
            type: 'love',
            source: 'explicit',
            inputMethod: 'tap',
          })
          .catch(() => undefined);
      }
    },
    [dislikedMap, likedMap, mockMode],
  );

  const toggleDislike = useCallback(
    (postId: string) => {
      const wasDisliked = Boolean(dislikedMap[postId]);
      const wasLiked = Boolean(likedMap[postId]);
      const nextDisliked = !wasDisliked;
      triggerHaptic('selection');
      setDislikedMap((prev) => ({ ...prev, [postId]: nextDisliked }));
      if (nextDisliked && wasLiked) {
        setLikedMap((prev) => ({ ...prev, [postId]: false }));
      }
      setCountsMap((prev) => {
        const cur = prev[postId] ?? { likes: 0, dislikes: 0, comments: 0 };
        return {
          ...prev,
          [postId]: {
            ...cur,
            dislikes: Math.max(0, cur.dislikes + (nextDisliked ? 1 : -1)),
            likes: nextDisliked && wasLiked ? Math.max(0, cur.likes - 1) : cur.likes,
          },
        };
      });

      if (nextDisliked) {
        handleReact(postId, 'dislike', 'tap');
      }
    },
    [dislikedMap, handleReact, likedMap],
  );

  const activePostId = items[activeIndex]?.post?.id;
  useEffect(() => {
    if (!activePostId || mockMode || countsMap[activePostId]) return;
    Promise.all([
      api.get(`/reactions/post/${activePostId}`).catch(() => null),
      api.get(`/posts/${activePostId}/comments`).catch(() => null),
    ]).then(([rx, cm]) => {
      const s = rx?.summary;
      const likes = Number(s?.love ?? 0) + Number(s?.fire ?? 0);
      const dislikes = Number(s?.dislike ?? 0);
      const comments = Array.isArray(cm?.items) ? cm.items.length : 0;
      setCountsMap((prev) =>
        prev[activePostId] ? prev : { ...prev, [activePostId]: { likes, dislikes, comments } },
      );
    });
  }, [activePostId, countsMap, mockMode]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    };
  }, []);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
      const first = viewableItems.find((v) => v.isViewable && typeof v.index === 'number');
      if (first && typeof first.index === 'number') {
        setActiveIndex(first.index);
        setPaused(false);
      }
    },
  ).current;

  const renderItem = ({ item, index }: { item: any; index: number }) => {
    const active = index === activeIndex;
    const { post, author, reason } = item;
    const isLiked = Boolean(likedMap[post.id]);
    const isDisliked = Boolean(dislikedMap[post.id]);
    const isSaved = Boolean(savedMap[post.id]);
    const counts = countsMap[post.id] ?? { likes: 0, dislikes: 0, comments: 0 };

    return (
      <View style={[styles.page, { height: feedHeight }]}>
        <VideoClip
          url={post.media?.url}
          active={active}
          paused={paused}
          muted={muted}
          accentColor={post.accentColor ?? colors.cyan}
          caption={post.caption}
        />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={(e) => {
            const now = Date.now();
            const { locationX, locationY } = e.nativeEvent;
            if (lastTapRef.current.postId === post.id && now - lastTapRef.current.time < 260) {
              if (singleTapTimerRef.current) {
                clearTimeout(singleTapTimerRef.current);
                singleTapTimerRef.current = null;
              }
              lastTapRef.current = { time: 0, postId: null };
              toggleLike(post.id, true);
              playHeartBurst(post.id, locationX, locationY);
            } else {
              lastTapRef.current = { time: now, postId: post.id };
              if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
              singleTapTimerRef.current = setTimeout(() => {
                singleTapTimerRef.current = null;
                triggerHaptic('selection');
                setPaused((p) => !p);
              }, 240);
            }
          }}
          onLongPress={() => {
            if (singleTapTimerRef.current) {
              clearTimeout(singleTapTimerRef.current);
              singleTapTimerRef.current = null;
            }
            triggerHaptic('selection');
            setSelectedPostForOverlay({ ...post, _trigger: 'radial', _ts: Date.now() });
          }}
        />

        {burstHeart && burstHeart.postId === post.id ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.doubleTapHeart,
              {
                left: burstHeart.x - 56,
                top: burstHeart.y - 56,
                opacity: heartOpacity,
                transform: [{ scale: heartScale }, { rotate: '-8deg' }],
              },
            ]}
          >
            <View style={styles.doubleTapGlow} />
            <HeartIcon color="#FF4D88" size={92} active />
          </Animated.View>
        ) : null}

        {/* Bottom-left metadata */}
        <View style={[styles.metaBottom, { paddingBottom: spacing.xl }]}>
          <TouchableOpacity
            onPress={() => navigation.navigate('CreatorProfile', { handle: author.handle })}
            style={styles.authorPillWrap}
          >
            <LinearGradient
              colors={gradients.glassRim}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.authorPillRim}
            >
              <LinearGradient
                colors={['rgba(18,22,38,0.78)', 'rgba(8,10,18,0.84)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.authorRow}
              >
                <Avatar name={author.displayName} uri={author.avatarUrl} size={38} ring />
                <View style={{ marginLeft: spacing.sm, paddingRight: spacing.xs }}>
                  <Text style={type.subtitle}>@{author.handle}</Text>
                  <Text style={type.caption}>{reason}</Text>
                </View>
              </LinearGradient>
            </LinearGradient>
          </TouchableOpacity>

          <Text style={[type.body, styles.caption]}>{post.caption}</Text>

          <View style={styles.tagRow}>
            {post.placeName ? <Chip active label={`⌖ ${post.placeName}`} /> : null}
            {(post.tags ?? []).slice(0, 3).map((t: string) => (
              <Chip key={t} label={`#${t}`} />
            ))}
          </View>

          <SlotHost
            name="feed.cardFooter"
            props={{
              post,
              active,
              onReact: (r: string, m?: string) => handleReact(post.id, r, m),
            }}
          />
        </View>

        {/* Right action rail — Instagram Reels layout in QICTOK theme */}
        <View style={styles.actionRail}>
          <RailButton
            svgIcon={
              <HeartIcon color={isLiked ? '#FF4D88' : colors.text} size={23} active={isLiked} />
            }
            label={counts.likes > 0 ? formatMetric(counts.likes) : 'Like'}
            active={isLiked}
            activeBorderColors={['#FF4D88', '#9B7BFF']}
            onPress={() => toggleLike(post.id)}
          />
          <RailButton
            svgIcon={
              <DislikeIcon
                color={isDisliked ? '#FF7A59' : colors.text}
                size={21}
                active={isDisliked}
              />
            }
            label={counts.dislikes > 0 ? formatMetric(counts.dislikes) : 'Dislike'}
            active={isDisliked}
            activeBorderColors={['#FF7A59', '#FF4D88']}
            onPress={() => toggleDislike(post.id)}
          />

          <SlotHost
            name="feed.actionRail"
            props={{
              post,
              active,
              commentCount: counts.comments,
              navigate: navigation.navigate,
              onOpenComments: () =>
                setSelectedPostForOverlay({ ...post, _trigger: 'comments', _ts: Date.now() }),
            }}
          />

          <RailButton
            svgIcon={
              <BookmarkIcon
                color={isSaved ? colors.cyan : colors.text}
                size={21}
                active={isSaved}
              />
            }
            label={isSaved ? 'Saved' : 'Save'}
            active={isSaved}
            onPress={() => {
              setSavedMap((prev) => ({ ...prev, [post.id]: !isSaved }));
              if (!isSaved) handleReact(post.id, 'save', 'tap');
            }}
          />
          <RailButton
            svgIcon={
              <VolumeIcon color={!muted ? colors.cyan : colors.textDim} size={21} muted={muted} />
            }
            label={muted ? 'Muted' : 'Sound'}
            active={!muted}
            onPress={() => setMuted((m) => !m)}
          />
        </View>

        {active ? (
          <SlotHost
            name="feed.overlay"
            props={{
              post,
              active,
              selectedOverlay: selectedPostForOverlay,
              clearOverlay: () => setSelectedPostForOverlay(null),
              onReact: (r: string, m?: string) => handleReact(post.id, r, m),
              onCommentAdded: (id: string) =>
                setCountsMap((prev) => {
                  const cur = prev[id] ?? { likes: 0, dislikes: 0, comments: 0 };
                  return { ...prev, [id]: { ...cur, comments: cur.comments + 1 } };
                }),
            }}
          />
        ) : null}
      </View>
    );
  };

  return (
    <View
      style={styles.root}
      onLayout={(e) => {
        const h = e.nativeEvent.layout.height;
        if (h > 300) setFeedHeight(h);
      }}
    >
      {items.length === 0 && !loading ? (
        <View style={styles.empty}>
          <Text style={type.subtitle}>No clips matched right now</Text>
          <TouchableOpacity onPress={loadFeed} style={styles.retryBtn}>
            <Text style={{ color: colors.bg, fontWeight: '700' }}>Refresh Feed</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.post.id}
          renderItem={renderItem}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={feedHeight}
          decelerationRate="fast"
          getItemLayout={(_, i) => ({ length: feedHeight, offset: feedHeight * i, index: i })}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={3}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 65 }}
        />
      )}

      {/* Top Ambient Chrome */}
      <LinearGradient
        colors={['rgba(5, 6, 10, 0.88)', 'rgba(5, 6, 10, 0.50)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.topChrome, { paddingTop: insets.top + 10 }]}
      >
        <View style={styles.topRow}>
          <View style={styles.brandWrap}>
            <LinearGradient
              colors={gradients.orb}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.brandOrb, shadows.glowCyan]}
            />
            <Text style={type.wordmark}>Q I C T O K</Text>
          </View>
          <View style={styles.topIcons}>
            <TouchableOpacity onPress={() => navigation.navigate('Notifications')}>
              <LinearGradient
                colors={gradients.glassRim}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconRim}
              >
                <View style={styles.iconPill}>
                  <Text style={{ color: colors.text }}>🔔</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
              <LinearGradient
                colors={gradients.glassRim}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconRim}
              >
                <View style={styles.iconPill}>
                  <Text style={{ color: colors.text }}>⚙</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        <SlotHost name="feed.top" props={{ navigate: navigation.navigate }} />

        {toast ? (
          <View style={styles.toast}>
            <Text style={[type.chip, { color: colors.bg }]}>{toast}</Text>
          </View>
        ) : null}

        {error ? (
          <TouchableOpacity onPress={loadFeed} style={styles.errBar}>
            <Text style={[type.caption, { color: colors.danger }]}>{error} (Tap to retry)</Text>
          </TouchableOpacity>
        ) : null}
      </LinearGradient>

      {loading ? (
        <View style={styles.loaderOverlay} pointerEvents="none">
          <ActivityIndicator color={colors.cyan} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  page: { width: '100%', position: 'relative', overflow: 'hidden' },
  topChrome: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandOrb: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  topIcons: { flexDirection: 'row', gap: 8 },
  iconRim: {
    width: 36,
    height: 36,
    borderRadius: 18,
    padding: 1,
  },
  iconPill: {
    flex: 1,
    borderRadius: 17,
    backgroundColor: 'rgba(13,17,30,0.84)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaBottom: {
    position: 'absolute',
    left: spacing.md,
    right: 84,
    bottom: 84,
  },
  authorPillWrap: {
    alignSelf: 'flex-start',
    marginBottom: spacing.sm,
  },
  authorPillRim: {
    borderRadius: radius.pill,
    padding: 1,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  caption: {
    marginBottom: spacing.sm,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  actionRail: {
    position: 'absolute',
    right: spacing.md,
    bottom: 84,
    alignItems: 'center',
    gap: 11,
  },
  doubleTapHeart: {
    position: 'absolute',
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
    elevation: 16,
  },
  doubleTapGlow: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255, 77, 136, 0.24)',
  },
  railBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(11,13,20,0.72)',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railIcon: { color: colors.text, fontSize: 16 },
  railLabel: { color: colors.textDim, fontSize: 9.5, marginTop: 1 },
  toast: {
    alignSelf: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.cyan,
  },
  errBar: {
    alignSelf: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: 'rgba(11,13,20,0.88)',
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  retryBtn: {
    backgroundColor: colors.cyan,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  loaderOverlay: { position: 'absolute', bottom: 90, alignSelf: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
