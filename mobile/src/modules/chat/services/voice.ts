import SoundPlayer from 'react-native-nitro-sound';

class VoiceRecorderService {
  private isRecording = false;
  private lastDurationMs = 0;

  async startRecording(onMeter?: (ms: number) => void): Promise<string | null> {
    if (this.isRecording) return null;
    this.isRecording = true;
    this.lastDurationMs = 0;
    try {
      SoundPlayer.addRecordBackListener((e) => {
        this.lastDurationMs = Math.round(e.currentPosition);
        onMeter?.(this.lastDurationMs);
      });
      return await SoundPlayer.startRecorder();
    } catch {
      return null;
    }
  }

  async stopRecording(): Promise<{ path: string; durationMs: number } | null> {
    if (!this.isRecording) return null;
    this.isRecording = false;
    try {
      const path = await SoundPlayer.stopRecorder();
      SoundPlayer.removeRecordBackListener();
      return { path, durationMs: Math.max(1000, this.lastDurationMs) };
    } catch {
      return { path: 'mock-voice.m4a', durationMs: Math.max(1500, this.lastDurationMs) };
    }
  }

  async playUrl(url: string): Promise<void> {
    try {
      await SoundPlayer.stopPlayer().catch(() => undefined);
      await SoundPlayer.startPlayer(url);
    } catch {
      // fallback gracefully on mock url or emulator without audio output
    }
  }

  async stopPlayback(): Promise<void> {
    await SoundPlayer.stopPlayer().catch(() => undefined);
  }
}

export const voiceRecorder = new VoiceRecorderService();
