import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  api,
  AuroraSweep,
  Avatar,
  BackChevronIcon,
  ChevronDownIcon,
  Chip,
  colors,
  GlassCard,
  gradients,
  GridTabIcon,
  MoreDotsIcon,
  NavReelsIcon,
  PlayTabIcon,
  radius,
  Screen,
  spacing,
  TaggedTabIcon,
  triggerHaptic,
  type,
  useSession,
} from '../../core';
import { MOCK_CREATORS, MOCK_FEED_ITEMS } from '../../core/mock/media';

type ProfileTabKey = 'grid' | 'reels' | 'videos' | 'ar';

const TILE_PALETTES: readonly [string, string, string][] = [
  ['#133B5C', '#1D2B64', '#090D18'],
  ['#3B1954', '#26174A', '#0A0D18'],
  ['#0F4C5C', '#192A56', '#080C16'],
  ['#4A154B', '#281C59', '#090C16'],
  ['#164E63', '#312E81', '#090D18'],
  ['#37215C', '#4C1D4E', '#080B14'],
];

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

export const CreatorProfileScreen: React.FC<{ navigation: any; route?: any }> = ({
  navigation,
  route,
}) => {
  const { session, mockMode } = useSession();
  const handleParam: string | undefined = route?.params?.handle;
  const targetHandle = handleParam || session?.user.handle || 'ananya';
  const [data, setData] = useState<any | null>(null);
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [contentTab, setContentTab] = useState<ProfileTabKey>('videos');
  const [showHighlights, setShowHighlights] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const load = useCallback(async () => {
    if (mockMode) {
      const found =
        MOCK_CREATORS.find((c) => c.handle === targetHandle) ??
        (targetHandle === session?.user.handle
          ? {
              id: session?.user.id ?? 'me',
              handle: session?.user.handle ?? 'you',
              displayName: session?.user.displayName ?? 'You',
              bio: session?.user.bio ?? 'QICTOK Creator',
              followersCount: 12400,
              followingCount: 48,
              isFollowing: false,
            }
          : MOCK_CREATORS[0]);
      setFollowing(found.isFollowing);
      setData({
        profile: {
          user_id: found.id,
          handle: found.handle,
          display_name: found.displayName,
          bio: found.bio,
          followers_count: found.followersCount,
          following_count: found.followingCount,
          isMe: found.handle === session?.user.handle,
        },
        arCards: [
          { id: 'ar-1', title: 'Top Moments', subtitle: '3D memory reel', badge: 'AR' },
          { id: 'ar-2', title: 'Places', subtitle: 'Geo pins & sunrise trails', badge: 'MAP' },
        ],
        highlights: [
          { id: 'hl-1', title: 'Tokyo' },
          { id: 'hl-2', title: 'Night Eats' },
          { id: 'hl-3', title: 'Moods' },
        ],
        posts: MOCK_FEED_ITEMS.map((x) => ({
          id: x.post.id,
          caption: x.post.caption,
          tags: x.post.tags,
          media_url: x.post.media?.url,
        })),
      });
      return;
    }

    setLoading(true);
    try {
      const res = await api.get(`/profiles/${encodeURIComponent(targetHandle)}`);
      setData(res);
      setFollowing(Boolean(res.profile?.isFollowing));
    } finally {
      setLoading(false);
    }
  }, [mockMode, targetHandle, session]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleFollow = async () => {
    if (!data?.profile?.user_id) return;
    triggerHaptic('selection');
    const next = !following;
    setFollowing(next);
    if (!mockMode) {
      if (next) {
        await api.post(`/follows/${data.profile.user_id}`, {}).catch(() => undefined);
      } else {
        await api.del(`/follows/${data.profile.user_id}`).catch(() => undefined);
      }
    }
  };

  const p = data?.profile;
  const isMe = Boolean(p?.isMe || (!handleParam && targetHandle === session?.user.handle));
  const posts: any[] = data?.posts ?? [];
  const highlights: any[] = data?.highlights ?? [];
  const arCards: any[] = data?.arCards ?? [];
  const mutualHandles = ['ananya', 'maya.eats', 'riya', 'karan']
    .filter((h) => h !== (p?.handle ?? targetHandle))
    .slice(0, 2);

  const openClip = (po: any) => {
    if (!po?.media_url) return;
    triggerHaptic('selection');
    navigation.navigate('StoryViewer', {
      ring: {
        storyId: po.id,
        authorId: p?.user_id,
        handle: p?.handle ?? targetHandle,
        displayName: p?.display_name ?? targetHandle,
        avatarUrl: p?.avatar_url,
        caption: po.caption,
        mediaUrl: po.media_url,
        mediaKind: 'video',
      },
    });
  };

  return (
    <Screen noPadding>
      <AuroraSweep height={180} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Pixel-matched Header: < | username | ... */}
        <View style={styles.topBar}>
          <View style={styles.topSideLeft}>
            {handleParam || navigation.canGoBack() ? (
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                hitSlop={10}
                accessibilityLabel="Back"
              >
                <BackChevronIcon color={colors.text} size={24} />
              </TouchableOpacity>
            ) : null}
          </View>

          <Text numberOfLines={1} style={styles.headerUsername}>
            {p?.handle || targetHandle}
          </Text>

          <View style={styles.topSideRight}>
            <TouchableOpacity
              onPress={() => {
                triggerHaptic('selection');
                setMenuOpen(true);
              }}
              hitSlop={10}
              accessibilityLabel="Profile options"
            >
              <MoreDotsIcon color={colors.text} size={22} />
            </TouchableOpacity>
          </View>
        </View>

        {loading && !p ? (
          <ActivityIndicator color={colors.cyan} style={{ marginTop: 48 }} />
        ) : null}

        {p ? (
          <>
            {/* Avatar left + 3-column metrics right */}
            <View style={styles.profileRow}>
              <Avatar name={p.display_name} uri={p.avatar_url} size={82} ring />

              <View style={styles.statsRow}>
                <View style={styles.statBlock}>
                  <Text style={styles.statValue}>{posts.length}</Text>
                  <Text style={styles.statLabel}>Posts</Text>
                </View>
                <View style={styles.statBlock}>
                  <Text style={styles.statValue}>{formatCount(p.followers_count ?? 0)}</Text>
                  <Text style={styles.statLabel}>Followers</Text>
                </View>
                <View style={styles.statBlock}>
                  <Text style={styles.statValue}>{formatCount(p.following_count ?? 0)}</Text>
                  <Text style={styles.statLabel}>Following</Text>
                </View>
              </View>
            </View>

            {/* Left-aligned Bio Block */}
            <View style={styles.bioSection}>
              <Text style={styles.bioName}>{p.display_name}</Text>
              <Text style={styles.bioCategory}>Creator</Text>
              {p.bio ? <Text style={styles.bioText}>{p.bio}</Text> : null}
              <Text style={styles.bioLink}>qictok.app/@{p.handle}</Text>
              <Text style={styles.followedBy}>
                {isMe ? (
                  <>
                    Following{' '}
                    <Text style={styles.followedByBold}>{p.following_count ?? 0} creators</Text> on
                    QICTOK
                  </>
                ) : (
                  <>
                    Followed by{' '}
                    <Text style={styles.followedByBold}>{mutualHandles[0]}</Text> and{' '}
                    <Text style={styles.followedByBold}>{mutualHandles[1]}</Text>
                  </>
                )}
              </Text>
            </View>

            {/* Compact 4-button Horizontal Action Row */}
            <View style={styles.actionRow}>
              {!isMe ? (
                <>
                  <TouchableOpacity
                    onPress={toggleFollow}
                    activeOpacity={0.9}
                    style={{ flex: 1 }}
                  >
                    {following ? (
                      <View style={styles.secondaryBtn}>
                        <Text style={styles.secondaryBtnText}>Following</Text>
                      </View>
                    ) : (
                      <LinearGradient
                        colors={gradients.cta}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.primaryBtn}
                      >
                        <Text style={styles.primaryBtnText}>Follow</Text>
                      </LinearGradient>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate('ChatThread', {
                        peerId: p.user_id,
                        peerName: p.display_name,
                        peerHandle: p.handle,
                      })
                    }
                    style={[styles.secondaryBtn, { flex: 1 }]}
                  >
                    <Text style={styles.secondaryBtnText}>Message</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate('Call', {
                        calleeId: p.user_id,
                        peerName: p.display_name,
                        peerHandle: p.handle,
                        type: 'video',
                        outgoing: true,
                      })
                    }
                    style={[styles.secondaryBtn, { flex: 1 }]}
                  >
                    <Text style={styles.secondaryBtnText}>Call</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <TouchableOpacity
                    onPress={() => navigation.navigate('Saved')}
                    activeOpacity={0.9}
                    style={{ flex: 1 }}
                  >
                    <LinearGradient
                      colors={gradients.cta}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.primaryBtn}
                    >
                      <Text style={styles.primaryBtnText}>Saved</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => navigation.navigate('Settings')}
                    style={[styles.secondaryBtn, { flex: 1 }]}
                  >
                    <Text style={styles.secondaryBtnText}>Settings</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => navigation.navigate('CreatorUpload')}
                    style={[styles.secondaryBtn, { flex: 1 }]}
                  >
                    <Text style={styles.secondaryBtnText}>New Clip</Text>
                  </TouchableOpacity>
                </>
              )}

              <TouchableOpacity
                onPress={() => {
                  triggerHaptic('selection');
                  setShowHighlights((v) => !v);
                }}
                style={styles.chevronBtn}
                accessibilityLabel="Toggle highlights"
              >
                <ChevronDownIcon color={colors.text} size={16} />
              </TouchableOpacity>
            </View>

            {/* Optional Expandable Highlights Drawer */}
            {showHighlights ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.highlightsTray}
              >
                {highlights.map((h: any) => (
                  <View key={h.id} style={{ alignItems: 'center' }}>
                    <LinearGradient colors={gradients.orb} style={styles.hlCircle}>
                      <View style={styles.hlInner}>
                        <Text style={type.chip}>{h.title.slice(0, 2)}</Text>
                      </View>
                    </LinearGradient>
                    <Text style={[type.caption, { marginTop: 4 }]}>{h.title}</Text>
                  </View>
                ))}
              </ScrollView>
            ) : null}

            {/* 4-Tab Content Bar matching reference screenshot */}
            <View style={styles.contentTabs}>
              {(
                [
                  { key: 'grid', label: 'Posts grid' },
                  { key: 'reels', label: 'Highlights' },
                  { key: 'videos', label: 'Video clips' },
                  { key: 'ar', label: 'AR cards' },
                ] as const
              ).map((t) => {
                const active = contentTab === t.key;
                const iconColor = active ? colors.text : colors.textFaint;
                return (
                  <TouchableOpacity
                    key={t.key}
                    onPress={() => {
                      triggerHaptic('selection');
                      setContentTab(t.key);
                    }}
                    style={styles.contentTabBtn}
                    accessibilityLabel={t.label}
                  >
                    {t.key === 'grid' ? <GridTabIcon color={iconColor} size={21} /> : null}
                    {t.key === 'reels' ? <NavReelsIcon color={iconColor} size={21} active={active} /> : null}
                    {t.key === 'videos' ? <PlayTabIcon color={iconColor} size={21} /> : null}
                    {t.key === 'ar' ? <TaggedTabIcon color={iconColor} size={21} /> : null}
                    {active ? (
                      <LinearGradient
                        colors={gradients.cta}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.contentTabIndicator}
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Tab Content */}
            {(contentTab === 'grid' || contentTab === 'videos') ? (
              posts.length > 0 ? (
                <View style={styles.grid}>
                  {posts.map((po: any, idx: number) => {
                    const palette = TILE_PALETTES[idx % TILE_PALETTES.length]!;
                    const tileRatio = contentTab === 'videos' ? 0.82 : 1;
                    return (
                      <TouchableOpacity
                        key={po.id}
                        onPress={() => openClip(po)}
                        activeOpacity={0.88}
                        style={[styles.gridItemWrap, { aspectRatio: tileRatio }]}
                      >
                        <LinearGradient
                          colors={palette}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.gridTile}
                        >
                          {po.thumbnail_url ? (
                            <Image
                              source={{ uri: po.thumbnail_url }}
                              style={StyleSheet.absoluteFill}
                              resizeMode="cover"
                            />
                          ) : null}
                          <LinearGradient
                            colors={['transparent', 'rgba(5, 6, 10, 0.78)']}
                            style={StyleSheet.absoluteFill}
                          />
                          {contentTab === 'videos' ? (
                            <View style={styles.playBadge}>
                              <PlayTabIcon color={colors.text} size={13} />
                            </View>
                          ) : null}
                          <Text numberOfLines={2} style={styles.tileCaption}>
                            {po.caption}
                          </Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.emptyTab}>
                  <Text style={type.subtitle}>No clips published yet</Text>
                  {isMe ? (
                    <TouchableOpacity
                      onPress={() => navigation.navigate('CreatorUpload')}
                      style={{ marginTop: spacing.md }}
                    >
                      <Text style={[type.chip, { color: colors.cyan }]}>+ Create your first clip</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              )
            ) : null}

            {contentTab === 'reels' ? (
              <View style={styles.grid}>
                {highlights.map((h: any, idx: number) => (
                  <View key={h.id} style={[styles.gridItemWrap, { aspectRatio: 0.88 }]}>
                    <LinearGradient
                      colors={TILE_PALETTES[(idx + 2) % TILE_PALETTES.length]!}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.gridTile}
                    >
                      <Text style={type.subtitle}>{h.title}</Text>
                      <Text style={type.caption}>Highlight Reel</Text>
                    </LinearGradient>
                  </View>
                ))}
              </View>
            ) : null}

            {contentTab === 'ar' ? (
              <View style={styles.arSection}>
                {arCards.map((c: any) => (
                  <GlassCard key={c.id} style={styles.arCard}>
                    <Chip label={c.badge} active />
                    <Text style={[type.subtitle, { marginTop: spacing.sm }]}>{c.title}</Text>
                    <Text style={type.caption}>{c.subtitle}</Text>
                  </GlassCard>
                ))}
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      {/* Overflow Menu Modal for Saved / Settings / Notifications */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.modalBg} onPress={() => setMenuOpen(false)}>
          <Pressable onPress={() => undefined} style={styles.menuSheetWrap}>
            <GlassCard strong>
              <Text style={[type.subtitle, { marginBottom: spacing.md }]}>Profile Menu</Text>
              <TouchableOpacity
                onPress={() => {
                  setMenuOpen(false);
                  navigation.navigate('Saved');
                }}
                style={styles.menuItem}
              >
                <Text style={type.body}>★  Saved Clips</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setMenuOpen(false);
                  navigation.navigate('Notifications');
                }}
                style={styles.menuItem}
              >
                <Text style={type.body}>🔔  Notifications</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setMenuOpen(false);
                  navigation.navigate('Settings');
                }}
                style={styles.menuItem}
              >
                <Text style={type.body}>⚙  Settings & Consents</Text>
              </TouchableOpacity>
            </GlassCard>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
};

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: 92,
  },
  topBar: {
    height: 46,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topSideLeft: {
    width: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  topSideRight: {
    width: 36,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  headerUsername: {
    flex: 1,
    textAlign: 'center',
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  statsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginLeft: 12,
  },
  statBlock: {
    alignItems: 'center',
  },
  statValue: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  statLabel: {
    color: colors.textDim,
    fontSize: 12.5,
    marginTop: 1,
  },
  bioSection: {
    paddingHorizontal: 16,
    marginTop: 12,
  },
  bioName: {
    color: colors.text,
    fontSize: 14.5,
    fontWeight: '700',
  },
  bioCategory: {
    color: colors.textDim,
    fontSize: 13,
    marginTop: 1,
  },
  bioText: {
    color: colors.text,
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 2,
  },
  bioLink: {
    color: colors.cyan,
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  followedBy: {
    color: colors.textDim,
    fontSize: 12.5,
    marginTop: 4,
  },
  followedByBold: {
    color: colors.text,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    marginTop: 14,
  },
  primaryBtn: {
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: colors.bg,
    fontSize: 13.5,
    fontWeight: '700',
  },
  secondaryBtn: {
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(20, 24, 38, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: colors.text,
    fontSize: 13.5,
    fontWeight: '600',
  },
  chevronBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(20, 24, 38, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightsTray: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: spacing.md,
  },
  hlCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    padding: 2,
  },
  hlInner: {
    flex: 1,
    borderRadius: 27,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentTabs: {
    flexDirection: 'row',
    marginTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.10)',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.10)',
  },
  contentTabBtn: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  contentTabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItemWrap: {
    width: '33.333%',
    padding: 0.75,
  },
  gridTile: {
    flex: 1,
    padding: 8,
    justifyContent: 'flex-end',
    position: 'relative',
    overflow: 'hidden',
  },
  playBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(5, 6, 10, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileCaption: {
    color: colors.text,
    fontSize: 11.5,
    fontWeight: '600',
    lineHeight: 15,
  },
  emptyTab: {
    paddingVertical: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arSection: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  arCard: {
    width: '100%',
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(5, 6, 10, 0.74)',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 42,
  },
  menuSheetWrap: {
    width: '92%',
  },
  menuItem: {
    paddingVertical: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.10)',
  },
});
