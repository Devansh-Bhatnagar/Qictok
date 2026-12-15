import {
  mediaDevices,
  MediaStream,
  RTCIceCandidate,
  RTCPeerConnection,
  RTCSessionDescription,
} from 'react-native-webrtc';
import InCallManager from 'react-native-incall-manager';
import { realtime } from '../../../core/services/realtime';

export interface PeerSession {
  pc: RTCPeerConnection;
  localStream: MediaStream | null;
  cleanup: () => void;
}

export async function startWebRtcSession(options: {
  callId: string;
  isCaller: boolean;
  isVideo: boolean;
  iceServers: Array<{ urls: string | string[]; username?: string; credential?: string }>;
  onRemoteStream: (stream: MediaStream) => void;
}): Promise<PeerSession> {
  const pc = new RTCPeerConnection({ iceServers: options.iceServers as any });

  InCallManager.start({ media: options.isVideo ? 'video' : 'audio' });
  InCallManager.setForceSpeakerphoneOn(options.isVideo);

  let localStream: MediaStream | null = null;
  try {
    localStream = (await mediaDevices.getUserMedia({
      audio: true,
      video: options.isVideo ? { facingMode: 'user', frameRate: 30 } : false,
    })) as MediaStream;
    for (const track of localStream.getTracks()) {
      pc.addTrack(track, localStream);
    }
  } catch {
    // Graceful fallback if camera/mic denied in simulator
  }

  (pc as any).ontrack = (evt: any) => {
    const stream = evt?.streams?.[0];
    if (stream) options.onRemoteStream(stream);
  };

  (pc as any).onicecandidate = (evt: any) => {
    if (evt?.candidate) {
      realtime.send({
        type: 'call:ice',
        callId: options.callId,
        candidate: evt.candidate,
      });
    }
  };

  const offOffer = realtime.on('call:offer', async (msg) => {
    if (msg.callId !== options.callId || !msg.sdp) return;
    await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
    const ans = await pc.createAnswer();
    await pc.setLocalDescription(ans);
    realtime.send({ type: 'call:answer', callId: options.callId, sdp: ans });
  });

  const offAnswer = realtime.on('call:answer', async (msg) => {
    if (msg.callId !== options.callId || !msg.sdp) return;
    await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
  });

  const offIce = realtime.on('call:ice', async (msg) => {
    if (msg.callId !== options.callId || !msg.candidate) return;
    await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => undefined);
  });

  if (options.isCaller) {
    const offer = await pc.createOffer({});
    await pc.setLocalDescription(offer);
    realtime.send({ type: 'call:offer', callId: options.callId, sdp: offer });
  }

  return {
    pc,
    localStream,
    cleanup: () => {
      offOffer();
      offAnswer();
      offIce();
      localStream?.getTracks().forEach((t) => t.stop());
      pc.close();
      InCallManager.stop();
    },
  };
}
