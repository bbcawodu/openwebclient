import type { StoreReducer } from '../types.ts';

export interface ClientState extends Record<string, unknown> {
  route: { path: string; params: Record<string, string>; query: Record<string, string> };
  session: {
    authenticated: boolean;
    userId: string | null;
    accountPlan: string;
    expired: boolean;
    user?: Record<string, unknown> | null;
    token?: string | null;
  };
  profiles: { items: Array<Record<string, unknown>>; activeProfileId: string | null };
  catalog: {
    hero: Record<string, unknown> | null;
    rails: Array<Record<string, unknown>>;
    selectedItem: Record<string, unknown> | null;
    searchResults: Array<Record<string, unknown>>;
    query: string;
    currentEpisode?: Record<string, unknown> | null;
  };
  watchlist: Array<{ id: string; [key: string]: unknown }>;
  watchHistory: Array<{ id: string; updatedAt?: number; [key: string]: unknown }>;
  playhead: { itemId: string | null; positionSec: number; durationSec: number; state: string };
  upNext: { item: Record<string, unknown> | null; countdownSec: number; visible: boolean };
  settings: {
    appLanguage: string;
    audioLanguage: string;
    subtitleLanguage: string;
    closedCaptions: boolean;
    matureContentEnabled: boolean;
    autoplayNext: boolean;
    textDirection: 'ltr' | 'rtl';
    [key: string]: unknown;
  };
  notifications: Array<{ id: string; [key: string]: unknown }>;
  activePanel: string | null;
  activeError: Record<string, unknown> | null;
  featureFlags: Record<string, unknown>;
}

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
