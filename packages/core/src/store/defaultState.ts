import type { StoreReducer } from '../types.ts';
import type { ClientState } from './clientState.ts';

export type { ClientState } from './clientState.ts';

export function createDefaultClientState(): ClientState {
  return {
    route: { path: '/', params: {}, query: {} },
    session: { authenticated: false, userId: null, accountPlan: 'free', expired: false },
    profiles: { items: [], activeProfileId: null },
    catalog: { hero: null, rails: [], selectedItem: null, searchResults: [], query: '' },
    watchlist: [],
    watchHistory: [],
    playhead: { itemId: null, positionSec: 0, durationSec: 0, state: 'idle' },
    upNext: { item: null, countdownSec: 0, visible: false },
    settings: {
      appLanguage: 'en-US',
      audioLanguage: 'en-US',
      subtitleLanguage: 'off',
      closedCaptions: false,
      matureContentEnabled: false,
      autoplayNext: true,
      textDirection: 'ltr',
    },
    notifications: [],
    activePanel: null,
    activeError: null,
    featureFlags: {},
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

/** Default pure reducers handling auth, watchlist, history, settings, notifications, and playback actions. */
export const BUILT_IN_REDUCERS: Readonly<Record<string, StoreReducer<ClientState>>> = Object.freeze({
  'STATE/PATCH': (prev, payload) => {
    const rec = asRecord(payload);
    return rec ? { ...prev, ...rec } : prev;
  },
  'AUTH/SET_SESSION': (prev, payload) => {
    const rec = asRecord(payload);
    if (!rec) return prev;

    const user = asRecord(rec['user']);
    const authenticated = typeof rec['authenticated'] === 'boolean' ? rec['authenticated'] : rec['status'] === 'authenticated';
    const userId = typeof rec['userId'] === 'string' ? rec['userId'] : typeof user?.['id'] === 'string' ? user['id'] : prev.session.userId;

    return {
      ...prev,
      session: {
        ...prev.session,
        authenticated,
        userId,
        user: user ?? prev.session.user ?? null,
        token: typeof rec['token'] === 'string' ? rec['token'] : (prev.session.token ?? null),
        expired: Boolean(rec['expired']),
      },
    };
  },
  'WATCHLIST/TOGGLE': (prev, payload) => {
    const rec = asRecord(payload);
    if (!rec || typeof rec['id'] !== 'string') return prev;
    const item = rec as { id: string; [key: string]: unknown };
    const exists = prev.watchlist.some((w) => w.id === item.id);
    return {
      ...prev,
      watchlist: exists
        ? prev.watchlist.filter((w) => w.id !== item.id)
        : [item, ...prev.watchlist],
    };
  },
  'HISTORY/RECORD': (prev, payload) => {
    const rec = asRecord(payload);
    if (!rec || typeof rec['id'] !== 'string') return prev;
    const item = rec as { id: string; [key: string]: unknown };
    const filtered = prev.watchHistory.filter((h) => h.id !== item.id);
    return {
      ...prev,
      watchHistory: [{ ...item, updatedAt: Date.now() }, ...filtered].slice(0, 50),
    };
  },
  'HISTORY/CLEAR': (prev) => ({ ...prev, watchHistory: [] }),
  'SETTINGS/UPDATE': (prev, payload) => {
    const rec = asRecord(payload);
    return rec ? { ...prev, settings: { ...prev.settings, ...rec } } : prev;
  },
  'PROFILE/SELECT': (prev, payload) => ({
    ...prev,
    profiles: { ...prev.profiles, activeProfileId: typeof payload === 'string' ? payload : null },
  }),
  'NOTIFICATION/PUSH': (prev, payload) => {
    const rec = asRecord(payload);
    if (!rec) return prev;
    const note = {
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...rec,
    };
    return { ...prev, notifications: [...prev.notifications, note] };
  },
  'NOTIFICATION/DISMISS': (prev, payload) => ({
    ...prev,
    notifications: prev.notifications.filter((n) => n.id !== payload),
  }),
  'PLAYHEAD/UPDATE': (prev, payload) => {
    const rec = asRecord(payload);
    return rec ? { ...prev, playhead: { ...prev.playhead, ...rec } } : prev;
  },
  'ERROR/SET': (prev, payload) => ({ ...prev, activeError: asRecord(payload) }),
  'FLAGS/SET': (prev, payload) => {
    const rec = asRecord(payload);
    return rec ? { ...prev, featureFlags: { ...prev.featureFlags, ...rec } } : prev;
  },
});
