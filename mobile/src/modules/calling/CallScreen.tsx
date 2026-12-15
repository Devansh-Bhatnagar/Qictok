import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import InCallManager from 'react-native-incall-manager';
import { RTCView, type MediaStream } from 'react-native-webrtc';
import {
  api,
  AuroraSweep,
  Avatar,
  colors,
  friendlyError,
  Orb,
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
import { startWebRtcSession, type PeerSession } from './webrtc/peer';

export const CallScreen: React.FC<{ navigation: any; route: any }> = ({ navigation, route }) => {
  const { mockMode } = useSession();
  const {
    callId: initialCallId,
    calleeId,
    conversationId,
    peerName = 'QICTOK Peer',
    peerHandle = 'user',
    type: initialType = 'voice',
    outgoing = true,
  } = route?.params ?? {};

  const [callId, setCallId] = useState<string | null>(initialCallId ?? null);
  const [callType, setCallType] = useState<'voice' | 'video'>(initialType);
  const [status, setStatus] = useState<'ringing' | 'active' | 'ended'>(
    outgoing ? 'ringing' : 'ringing',
  );
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(initialType === 'video');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [captureBanner, setCaptureBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const peerRef = useRef<PeerSession | null>(null);

  useEffect(() => {
    setScreenCaptureProtection(true);
    const unsubCap = subscribeScreenCapture((evt) => {
      setCaptureBanner(
        evt.kind === 'recording' ? 'Screen recording detected!' : 'Screenshot detected!',
      );
      if (callId && !mockMode) {
        realtime.send({ type: 'call:capture_detected', callId, reason: evt.kind });
      }
    });
    return () => {
      unsubCap();
      setScreenCaptureProtection(false);
      peerRef.current?.cleanup();
    };
  }, [callId, mockMode]);

  useEffect(() => {
    if (status !== 'active') return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [status]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (mockMode) {
        const timer = setTimeout(() => {
          if (!cancelled) setStatus('active');
        }, 1200);
        return () => clearTimeout(timer);
      }

      try {
        let activeId = initialCallId;
        let iceServers: any[] = [{ urls: 'stun:stun.l.google.com:19302' }];
        if (outgoing) {
          const started = await api.post('/calls', {
            calleeId,
            conversationId,
            type: initialType,
          });
          activeId = started.call?.id;
          if (started.iceServers) iceServers = started.iceServers;
          setCallId(activeId);
        } else {
          const iceRes = await api.get('/calls/ice-servers').catch(() => null);
          if (iceRes?.iceServers) iceServers = iceRes.iceServers;
        }

        if (activeId && !cancelled && outgoing) {
          const session = await startWebRtcSession({
            callId: activeId,
            isCaller: true,
            isVideo: initialType === 'video',
            iceServers,
            onRemoteStream: (s) => {
              setRemoteStream(s);
              setStatus('active');
            },
          });
          peerRef.current = session;
          setLocalStream(session.localStream);
        }
      } catch (e) {
        if (!cancelled) setError(friendlyError(e));
      }
      return undefined;
    })();
    return () => {
      cancelled = true;
    };
  }, [mockMode, outgoing, calleeId, conversationId, initialType, initialCallId]);

  useEffect(() => {
    return realtime.on('call:state', (evt) => {
      if (evt.callId === callId && (evt.status === 'ended' || evt.status === 'rejected' || evt.status === 'missed')) {
        peerRef.current?.cleanup();
        setStatus('ended');
        navigation.goBack();
      }
    });
  }, [callId, navigation]);

  const acceptIncoming = async () => {
    triggerHaptic('notificationSuccess');
    setStatus('active');
    if (mockMode || !callId) return;
    const iceRes = await api.get('/calls/ice-servers').catch(() => null);
    const session = await startWebRtcSession({
      callId,
      isCaller: false,
      isVideo: callType === 'video',
      iceServers: iceRes?.iceServers ?? [{ urls: 'stun:stun.l.google.com:19302' }],
      onRemoteStream: (s) => setRemoteStream(s),
    });
    peerRef.current = session;
    setLocalStream(session.localStream);
  };

  const endCall = async (reject = false) => {
    triggerHaptic('notificationWarning');
    peerRef.current?.cleanup();
    if (!mockMode && callId) {
      await api.post(`/calls/${callId}/${reject ? 'reject' : 'end'}`, {}).catch(() => undefined);
    }
    navigation.goBack();
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    localStream?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  const toggleSpeaker = () => {
    const next = !speaker;
    setSpeaker(next);
    InCallManager.setForceSpeakerphoneOn(next);
  };

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  return (
    <Screen noPadding>
      <AuroraSweep height={280} />
      {remoteStream && callType === 'video' ? (
        <RTCView
          streamURL={remoteStream.toURL()}
          style={StyleSheet.absoluteFill}
          objectFit="cover"
        />
      ) : null}

      <View style={styles.container}>
        {captureBanner ? (
          <View style={styles.captureBanner}>
            <Text style={{ color: colors.bg, fontWeight: '700' }}>{captureBanner}</Text>
          </View>
        ) : null}

        <View style={styles.center}>
          <Orb size={108} listening={status === 'ringing'} />
          <View style={styles.avatarWrap}>
            <Avatar name={peerName} size={74} />
          </View>
          <Text style={[type.title, { marginTop: spacing.xl }]}>{peerName}</Text>
          <Text style={[type.caption, { color: colors.cyan }]}>@{peerHandle}</Text>
          <Text style={[type.body, { marginTop: spacing.sm }]}>
            {status === 'active' ? `${mm}:${ss} · Encrypted ${callType}` : `Ringing ${callType}...`}
          </Text>
          {error ? <Text style={[type.caption, { color: colors.danger, marginTop: spacing.sm }]}>{error}</Text> : null}
        </View>

        {!outgoing && status === 'ringing' ? (
          <View style={styles.controls}>
            <TouchableOpacity onPress={() => endCall(true)} style={[styles.ctrlBtn, styles.endBtn]}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>Decline</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={acceptIncoming}
              style={[styles.ctrlBtn, { backgroundColor: colors.success, borderColor: colors.success }]}
            >
              <Text style={{ color: colors.bg, fontWeight: '700' }}>Answer</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.controls}>
            <TouchableOpacity
              onPress={toggleMute}
              style={[styles.ctrlBtn, muted && styles.ctrlActive]}
            >
              <Text style={type.chip}>{muted ? 'Unmute' : 'Mute'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={toggleSpeaker}
              style={[styles.ctrlBtn, speaker && styles.ctrlActive]}
            >
              <Text style={type.chip}>{speaker ? 'Speaker On' : 'Earpiece'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const next = callType === 'voice' ? 'video' : 'voice';
                setCallType(next);
                if (!mockMode && callId) realtime.send({ type: 'call:upgrade', callId, toType: next });
              }}
              style={styles.ctrlBtn}
            >
              <Text style={type.chip}>{callType === 'voice' ? 'Video' : 'Audio'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => endCall(false)} style={[styles.ctrlBtn, styles.endBtn]}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>End</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', padding: spacing.xl },
  captureBanner: {
    backgroundColor: colors.warm,
    padding: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatarWrap: { marginTop: -90 },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  ctrlBtn: {
    flex: 1,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlActive: { borderColor: colors.cyan, backgroundColor: 'rgba(92,225,255,0.22)' },
  endBtn: { backgroundColor: colors.danger, borderColor: colors.danger },
});
