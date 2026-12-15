import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import {
  api,
  AuroraSweep,
  Chip,
  colors,
  friendlyError,
  GlassCard,
  GradientButton,
  radius,
  Screen,
  SlotHost,
  spacing,
  triggerHaptic,
  type,
  useSession,
} from '../../core';
import { PreviewCanvas } from './PreviewCanvas';

const TRACKS = ['Ambient Aurora', 'Tokyo Rain Lofi', 'Golden Horizon', 'No Music'];

export const CreatorUploadScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { mockMode } = useSession();
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [tagsRaw, setTagsRaw] = useState('travel, sunset');
  const [filterId, setFilterId] = useState('neon_pulse');
  const [backgroundId, setBackgroundId] = useState('aurora_night');
  const [arEffectId, setArEffectId] = useState('halo_crown');
  const [musicTrack, setMusicTrack] = useState(TRACKS[0]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pickGallery = async () => {
    const res = await launchImageLibrary({ mediaType: 'video', videoQuality: 'high' });
    const uri = res.assets?.[0]?.uri;
    if (uri) setMediaUri(uri);
  };

  const shootCamera = async () => {
    const res = await launchCamera({ mediaType: 'video', videoQuality: 'high' });
    const uri = res.assets?.[0]?.uri;
    if (uri) setMediaUri(uri);
  };

  const publish = async () => {
    setError(null);
    setStatus(null);
    setBusy(true);
    try {
      const tags = tagsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (mockMode) {
        await new Promise<void>((r) => setTimeout(r, 700));
        triggerHaptic('notificationSuccess');
        setStatus('Published to mock feed!');
        setCaption('');
        setTimeout(() => navigation.navigate('Home'), 600);
        return;
      }

      let uploadedUrl =
        'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4';
      if (mediaUri) {
        const target = await api.post('/media/upload-url', {
          contentType: 'video/mp4',
          kind: 'video',
        });
        if (target.uploadUrl) {
          const blob = await (await fetch(mediaUri)).blob();
          await fetch(target.uploadUrl, {
            method: 'PUT',
            headers: { 'content-type': 'video/mp4' },
            body: blob,
          });
          uploadedUrl = target.publicUrl || uploadedUrl;
        }
      }
      await api.post('/posts', {
        caption: caption.trim() || 'Captured on QICTOK Studio',
        tags,
        filterId,
        arEffectId,
        backgroundId,
        musicTrack: musicTrack === 'No Music' ? undefined : musicTrack,
        media: {
          kind: 'video',
          url: uploadedUrl,
          durationMs: 15000,
        },
      });
      triggerHaptic('notificationSuccess');
      setStatus('Clip published live!');
      setCaption('');
      navigation.navigate('Home');
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen noPadding>
      <AuroraSweep height={200} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={type.wordmark}>C R E A T O R  S T U D I O</Text>

        <View style={styles.pickerRow}>
          <TouchableOpacity onPress={shootCamera} style={styles.pickerBtn}>
            <Text style={type.chip}>● Record Clip</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={pickGallery} style={styles.pickerBtn}>
            <Text style={type.chip}>▤ Choose Gallery</Text>
          </TouchableOpacity>
        </View>

        <PreviewCanvas
          mediaUri={mediaUri}
          filterId={filterId}
          backgroundId={backgroundId}
          arEffectId={arEffectId}
        />

        <GlassCard style={styles.card}>
          <SlotHost
            name="upload.controls"
            props={{
              filterId,
              setFilterId,
              backgroundId,
              setBackgroundId,
              arEffectId,
              setArEffectId,
            }}
          />

          <Text style={[type.caption, { marginBottom: spacing.xs, marginTop: spacing.xs }]}>
            Music Track
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm, marginBottom: spacing.md }}
          >
            {TRACKS.map((tr) => (
              <Chip
                key={tr}
                label={tr}
                active={musicTrack === tr}
                onPress={() => setMusicTrack(tr)}
              />
            ))}
          </ScrollView>

          <Text style={type.caption}>Caption</Text>
          <TextInput
            value={caption}
            onChangeText={setCaption}
            placeholder="Describe this moment..."
            placeholderTextColor={colors.textFaint}
            style={styles.input}
          />

          <Text style={[type.caption, { marginTop: spacing.sm }]}>Tags (comma-separated)</Text>
          <TextInput
            value={tagsRaw}
            onChangeText={setTagsRaw}
            placeholder="travel, mountains, sunrise"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
          />
        </GlassCard>

        {status ? <Text style={[type.caption, { color: colors.cyan }]}>{status}</Text> : null}
        {error ? <Text style={[type.caption, { color: colors.danger }]}>{error}</Text> : null}

        <GradientButton
          label="Publish Clip"
          onPress={publish}
          loading={busy}
          style={{ marginTop: spacing.lg }}
        />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: 108 },
  pickerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginVertical: spacing.md,
  },
  pickerBtn: {
    flex: 1,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { marginTop: spacing.lg },
  input: {
    marginTop: spacing.xs,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    paddingHorizontal: spacing.md,
    color: colors.text,
  },
  publishBtn: {
    marginTop: spacing.lg,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishText: { color: colors.bg, fontWeight: '700', fontSize: 15 },
});
