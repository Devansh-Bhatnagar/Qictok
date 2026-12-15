import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  api,
  AuroraSweep,
  Avatar,
  Chip,
  colors,
  friendlyError,
  GlassCard,
  gradients,
  Orb,
  parseQuery,
  radius,
  Screen,
  spacing,
  startNativeSpeech,
  stopNativeSpeech,
  subscribeSpeechResults,
  triggerHaptic,
  type,
  useSession,
} from '../../core';
import { MOCK_CREATORS, MOCK_FEED_ITEMS } from '../../core/mock/media';

const SUGGESTIONS = [
  'Show me travel creators filming mountain sunrises',
  'Tokyo night street food',
  'Calm sunset music',
];

export const VoiceSearchScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { mockMode, mood } = useSession();
  const [queryText, setQueryText] = useState('');
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'videos' | 'creators' | 'places'>('videos');
  const [contextChip, setContextChip] = useState<string | null>(null);
  const [results, setResults] = useState<{ videos: any[]; creators: any[]; places: any[] }>(
    mockMode
      ? {
          videos: MOCK_FEED_ITEMS.map((i) => ({
            id: i.post.id,
            caption: i.post.caption,
            handle: i.author.handle,
            display_name: i.author.displayName,
            place_name: i.post.placeName,
          })),
          creators: MOCK_CREATORS,
          places: [
            { id: 'pl-1', name: 'Kedarkantha', region: 'Uttarakhand', country: 'India' },
            { id: 'pl-2', name: 'Tokyo', region: 'Tokyo', country: 'Japan' },
            { id: 'pl-3', name: 'Charminar Night Bazaar', region: 'Hyderabad', country: 'India' },
          ],
        }
      : { videos: [], creators: [], places: [] },
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mockMode) {
      runSearch('travel mountain sunrise street food');
    }
    return subscribeSpeechResults((p: any) => {
      if (p.text) setQueryText(p.text);
      if (p.isFinal && p.text) {
        setListening(false);
        runSearch(p.text);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockMode]);

  const toggleListening = async () => {
    triggerHaptic('selection');
    if (listening) {
      await stopNativeSpeech();
      setListening(false);
      if (!queryText.trim()) {
        setQueryText(SUGGESTIONS[0]);
        await runSearch(SUGGESTIONS[0]);
      }
      return;
    }
    setListening(true);
    const nativeStarted = !mockMode && (await startNativeSpeech('en-US'));
    if (!nativeStarted) {
      setTimeout(() => {
        setListening(false);
        const prompt = SUGGESTIONS[0];
        setQueryText(prompt);
        runSearch(prompt);
      }, 1100);
    }
  };

  const runSearch = async (textToSearch = queryText) => {
    const clean = textToSearch.trim();
    if (!clean) return;
    setError(null);
    setLoading(true);
    try {
      if (mockMode) {
        const parsed = parseQuery(clean, ['Kedarkantha', 'Tokyo', 'Charminar']);
        const q = clean.toLowerCase();
        const videos = MOCK_FEED_ITEMS.filter(
          (i) =>
            i.post.caption.toLowerCase().includes(q) ||
            parsed.topics.some((t) => i.post.tags.includes(t)),
        ).map((i) => ({
          id: i.post.id,
          caption: i.post.caption,
          handle: i.author.handle,
          display_name: i.author.displayName,
          place_name: i.post.placeName,
        }));
        const creators = MOCK_CREATORS.filter(
          (c) =>
            c.displayName.toLowerCase().includes(q) ||
            c.bio.toLowerCase().includes(q) ||
            parsed.topics.some((t) => c.bio.toLowerCase().includes(t.replace('_', ' '))),
        );
        setContextChip(`${mood} · ${parsed.topics.slice(0, 2).join(', ') || 'discover'}`);
        setResults({
          videos: videos.length ? videos : MOCK_FEED_ITEMS.slice(0, 2).map((i) => ({
            id: i.post.id,
            caption: i.post.caption,
            handle: i.author.handle,
            display_name: i.author.displayName,
            place_name: i.post.placeName,
          })),
          creators: creators.length ? creators : MOCK_CREATORS.slice(0, 3),
          places: [
            { id: 'pl-1', name: 'Kedarkantha', region: 'Uttarakhand', country: 'India' },
            { id: 'pl-2', name: 'Tokyo', region: 'Tokyo', country: 'Japan' },
          ],
        });
      } else {
        const res = await api.post('/search/voice', {
          text: clean,
          mood,
          dayOfWeek: new Date().getDay(),
        });
        setContextChip(res.contextChip ?? null);
        setResults(res.results ?? { videos: [], creators: [], places: [] });
      }
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen noPadding>
      <AuroraSweep height={220} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={type.wordmark}>V O I C E  D I S C O V E R</Text>
        <View style={styles.orbRow}>
          <Orb size={78} listening={listening} onPress={toggleListening} />
          <Text style={[type.caption, { marginTop: spacing.sm }]}>
            {listening ? 'Listening... tap orb to stop' : 'Tap orb to speak naturally'}
          </Text>
        </View>

        <View style={styles.searchBar}>
          <LinearGradient colors={gradients.glassRim} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.inputRim}>
            <TextInput
              value={queryText}
              onChangeText={setQueryText}
              placeholder="Ask for vibes, places, or creators..."
              placeholderTextColor={colors.textFaint}
              onSubmitEditing={() => runSearch()}
              style={styles.input}
            />
          </LinearGradient>
          <TouchableOpacity onPress={() => runSearch()} activeOpacity={0.9}>
            <LinearGradient colors={gradients.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.goBtn}>
              <Text style={{ color: colors.bg, fontWeight: '800' }}>Search</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm, marginVertical: spacing.md }}
        >
          {SUGGESTIONS.map((s) => (
            <Chip
              key={s}
              label={s}
              onPress={() => {
                setQueryText(s);
                runSearch(s);
              }}
            />
          ))}
        </ScrollView>

        {contextChip ? (
          <View style={{ alignSelf: 'flex-start', marginBottom: spacing.md }}>
            <Chip label={contextChip} active />
          </View>
        ) : null}

        <View style={styles.tabs}>
          {(['videos', 'creators', 'places'] as const).map((t) => (
            <Chip
              key={t}
              label={`${t.toUpperCase()} (${results[t].length})`}
              active={tab === t}
              onPress={() => setTab(t)}
            />
          ))}
        </View>

        {loading ? <ActivityIndicator color={colors.cyan} style={{ marginVertical: spacing.lg }} /> : null}
        {error ? <Text style={[type.caption, { color: colors.danger }]}>{error}</Text> : null}

        {tab === 'videos' &&
          results.videos.map((v) => (
            <GlassCard key={v.id} style={styles.card}>
              <Text style={type.subtitle}>{v.caption}</Text>
              <Text style={[type.caption, { marginTop: 4 }]}>
                @{v.handle} {v.place_name ? `· ${v.place_name}` : ''}
              </Text>
            </GlassCard>
          ))}

        {tab === 'creators' &&
          results.creators.map((c) => (
            <TouchableOpacity
              key={c.id}
              onPress={() => navigation.navigate('CreatorProfile', { handle: c.handle })}
            >
              <GlassCard style={styles.card}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <Avatar name={c.displayName} uri={c.avatarUrl} size={46} ring />
                  <View style={{ flex: 1 }}>
                    <Text style={type.subtitle}>{c.displayName}</Text>
                    <Text style={type.caption}>@{c.handle} · {c.bio}</Text>
                  </View>
                </View>
              </GlassCard>
            </TouchableOpacity>
          ))}

        {tab === 'places' &&
          results.places.map((p) => (
            <GlassCard key={p.id} style={styles.card}>
              <Text style={type.subtitle}>⌖ {p.name}</Text>
              <Text style={type.caption}>
                {[p.region, p.country].filter(Boolean).join(', ')}
              </Text>
            </GlassCard>
          ))}
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: 108 },
  orbRow: { alignItems: 'center', marginVertical: spacing.lg },
  searchBar: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  inputRim: {
    flex: 1,
    borderRadius: radius.pill,
    padding: 1,
  },
  input: {
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(11, 14, 24, 0.90)',
    paddingHorizontal: spacing.md,
    color: colors.text,
  },
  goBtn: {
    height: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md, flexWrap: 'wrap' },
  card: { marginBottom: spacing.sm },
});
