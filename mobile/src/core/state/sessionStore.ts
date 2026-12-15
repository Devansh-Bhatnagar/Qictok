import * as Keychain from 'react-native-keychain';

export interface UserSummary {
  id: string;
  phone?: string;
  handle: string;
  displayName: string;
  avatarUrl?: string | null;
  bio?: string | null;
  onboarded: boolean;
}

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: UserSummary;
}

const KEYCHAIN_SERVICE = 'com.qictok.app.session';
let memoryFallback: StoredSession | null = null;

export async function getSession(): Promise<StoredSession | null> {
  try {
    const creds = await Keychain.getGenericPassword({ service: KEYCHAIN_SERVICE });
    if (!creds) return memoryFallback;
    return JSON.parse(creds.password) as StoredSession;
  } catch {
    return memoryFallback;
  }
}

export async function saveSession(session: StoredSession): Promise<void> {
  memoryFallback = session;
  try {
    await Keychain.setGenericPassword('qictok-auth', JSON.stringify(session), {
      service: KEYCHAIN_SERVICE,
      accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
  } catch {
    // Fallback holds in memory only if Keystore is unavailable in headless Jest/CI
  }
}

export async function clearSession(): Promise<void> {
  memoryFallback = null;
  try {
    await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
  } catch {
    // ignore
  }
}
