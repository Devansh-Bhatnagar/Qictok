import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

const { QictokCapture } = NativeModules as {
  QictokCapture?: {
    setSecureScreen(enabled: boolean): Promise<boolean>;
    isScreenCaptured(): Promise<boolean>;
  };
};

const emitter = QictokCapture ? new NativeEventEmitter(QictokCapture as any) : null;

/**
 * Sets Android FLAG_SECURE (blocks screenshots & screen recording on protected screens)
 * and prepares native capture listeners on iOS & Android 14+.
 */
export async function setScreenCaptureProtection(enabled: boolean): Promise<boolean> {
  if (!QictokCapture) return false;
  try {
    return await QictokCapture.setSecureScreen(enabled);
  } catch {
    return false;
  }
}

export async function isCurrentlyCaptured(): Promise<boolean> {
  if (!QictokCapture) return false;
  try {
    return await QictokCapture.isScreenCaptured();
  } catch {
    return false;
  }
}

export function subscribeScreenCapture(
  onCapture: (event: { kind: 'screenshot' | 'recording'; captured: boolean }) => void,
): () => void {
  if (!emitter) return () => undefined;
  const sub = emitter.addListener('onCaptureDetected', (payload: any) => {
    onCapture({
      kind: payload?.kind === 'recording' ? 'recording' : 'screenshot',
      captured: Boolean(payload?.captured ?? true),
    });
  });
  return () => sub.remove();
}

export const CAPTURE_PLATFORM_NOTE = Platform.select({
  android: 'Protected via Android WindowManager.LayoutParams.FLAG_SECURE & capture callback.',
  ios: 'Monitored via UIScreen.capturedDidChangeNotification & UIApplication.userDidTakeScreenshotNotification.',
  default: 'Capture monitor active.',
});
