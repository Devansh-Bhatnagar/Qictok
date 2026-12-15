import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { config } from '../config';
import { api, setOnUnauthorized } from '../api/client';
import { DEMO_USER, MOCK_CONSENTS } from '../mock/media';
import { clearSession, getSession, saveSession, type StoredSession, type UserSummary } from './sessionStore';

export type Mood = 'relaxed' | 'focused' | 'joyful' | 'curious' | 'tired';
export type ConsentMap = Record<
  'camera' | 'microphone' | 'biometrics' | 'health' | 'location' | 'notifications',
  boolean
>;

interface SessionContextValue {
  ready: boolean;
  session: StoredSession | null;
  mockMode: boolean;
  setMockMode: (v: boolean) => void;
  mood: Mood;
  setMood: (m: Mood) => void;
  consents: ConsentMap;
  setConsent: (kind: keyof ConsentMap, val: boolean) => Promise<void>;
  signIn: (s: StoredSession) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (patch: Partial<UserSummary>) => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [mockMode, setMockMode] = useState<boolean>(config.mockMode);
  const [mood, setMood] = useState<Mood>('relaxed');
  const [consents, setConsents] = useState<ConsentMap>({ ...MOCK_CONSENTS });

  useEffect(() => {
    setOnUnauthorized(() => setSession(null));
    (async () => {
      const stored = await getSession();
      if (stored && (mockMode || stored.accessToken !== 'mock-access-token')) {
        setSession(stored);
      } else if (stored && !mockMode && stored.accessToken === 'mock-access-token') {
        await clearSession();
      } else if (config.devAutoLogin && mockMode) {
        const demo: StoredSession = {
          accessToken: 'mock-access-token',
          refreshToken: 'mock-refresh-token',
          user: DEMO_USER,
        };
        await saveSession(demo);
        setSession(demo);
      }
      setReady(true);
    })();
  }, [mockMode]);

  useEffect(() => {
    if (!mockMode && session?.accessToken && session.accessToken !== 'mock-access-token') {
      api
        .get('/me/consents')
        .then((r) => {
          if (r?.consents) setConsents((prev) => ({ ...prev, ...r.consents }));
        })
        .catch(() => undefined);
    }
  }, [mockMode, session?.accessToken]);

  const signIn = useCallback(async (s: StoredSession) => {
    await saveSession(s);
    setSession(s);
  }, []);

  const signInDemo = useCallback(async () => {
    const demo: StoredSession = {
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      user: DEMO_USER,
    };
    await saveSession(demo);
    setSession(demo);
  }, []);

  const signOut = useCallback(async () => {
    const cur = await getSession();
    if (cur && !mockMode) {
      await api.post('/auth/logout', { refreshToken: cur.refreshToken }).catch(() => undefined);
    }
    await clearSession();
    setSession(null);
  }, [mockMode]);

  const updateUser = useCallback(
    async (patch: Partial<UserSummary>) => {
      if (!session) return;
      const next: StoredSession = {
        ...session,
        user: { ...session.user, ...patch },
      };
      await saveSession(next);
      setSession(next);
    },
    [session],
  );

  const setConsent = useCallback(
    async (kind: keyof ConsentMap, val: boolean) => {
      setConsents((prev) => ({ ...prev, [kind]: val }));
      if (!mockMode && session) {
        await api.put('/me/consents', { [kind]: val }).catch(() => undefined);
      }
    },
    [mockMode, session],
  );

  return (
    <SessionContext.Provider
      value={{
        ready,
        session,
        mockMode,
        setMockMode,
        mood,
        setMood,
        consents,
        setConsent,
        signIn,
        signInDemo,
        signOut,
        updateUser,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be inside SessionProvider');
  return ctx;
}
