import { NativeEventEmitter, NativeModules } from 'react-native';

const { QictokSpeech } = NativeModules as {
  QictokSpeech?: {
    startListening(locale?: string): Promise<boolean>;
    stopListening(): Promise<boolean>;
    isAvailable(): Promise<boolean>;
  };
};

const emitter = QictokSpeech ? new NativeEventEmitter(QictokSpeech as any) : null;

export async function isSpeechAvailable(): Promise<boolean> {
  if (!QictokSpeech) return false;
  try {
    return await QictokSpeech.isAvailable();
  } catch {
    return false;
  }
}

export async function startNativeSpeech(locale = 'en-US'): Promise<boolean> {
  if (!QictokSpeech) return false;
  try {
    return await QictokSpeech.startListening(locale);
  } catch {
    return false;
  }
}

export async function stopNativeSpeech(): Promise<void> {
  if (!QictokSpeech) return;
  await QictokSpeech.stopListening().catch(() => undefined);
}

export function subscribeSpeechResults(
  onResult: (payload: { text: string; isFinal: boolean }) => void,
): () => void {
  if (!emitter) return () => undefined;
  const sub = emitter.addListener('onSpeechResult', (p: any) => {
    onResult({ text: String(p?.text ?? ''), isFinal: Boolean(p?.isFinal) });
  });
  return () => sub.remove();
}
