export function createDefaultClientState() {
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

export const BUILT_IN_REDUCERS = Object.freeze({
  'STATE/PATCH': (prev, payload) =>
    payload && typeof payload === 'object' ? { ...prev, ...payload } : prev,
  'AUTH/SET_SESSION': (prev, payload) =>
    payload && typeof payload === 'object'
      ? {
          ...prev,
          session: {
            ...prev.session,
            authenticated: payload.authenticated ?? payload.status === 'authenticated',
            userId: payload.userId ?? payload.user?.id ?? prev.session.userId,
            user: payload.user ?? prev.session.user ?? null,
            token: payload.token ?? prev.session.token ?? null,
            expired: Boolean(payload.expired),
          },
        }
      : prev,
  'WATCHLIST/TOGGLE': (prev, payload) => {
    if (!payload?.id) return prev;
    const exists = prev.watchlist.some((item) => item.id === payload.id);
    return {
      ...prev,
      watchlist: exists
        ? prev.watchlist.filter((item) => item.id !== payload.id)
        : [payload, ...prev.watchlist],
    };
  },
  'HISTORY/RECORD': (prev, payload) => {
    if (!payload?.id) return prev;
    const filtered = prev.watchHistory.filter((item) => item.id !== payload.id);
    return {
      ...prev,
      watchHistory: [{ ...payload, updatedAt: Date.now() }, ...filtered].slice(0, 50),
    };
  },
  'HISTORY/CLEAR': (prev) => ({ ...prev, watchHistory: [] }),
  'SETTINGS/UPDATE': (prev, payload) =>
    payload ? { ...prev, settings: { ...prev.settings, ...payload } } : prev,
  'PROFILE/SELECT': (prev, payload) => ({
    ...prev,
    profiles: { ...prev.profiles, activeProfileId: payload ?? null },
  }),
  'NOTIFICATION/PUSH': (prev, payload) => {
    if (!payload) return prev;
    const note = {
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...payload,
    };
    return { ...prev, notifications: [...prev.notifications, note] };
  },
  'NOTIFICATION/DISMISS': (prev, payload) => ({
    ...prev,
    notifications: prev.notifications.filter((n) => n.id !== payload),
  }),
  'PLAYHEAD/UPDATE': (prev, payload) =>
    payload ? { ...prev, playhead: { ...prev.playhead, ...payload } } : prev,
  'ERROR/SET': (prev, payload) => ({ ...prev, activeError: payload ?? null }),
  'FLAGS/SET': (prev, payload) =>
    payload ? { ...prev, featureFlags: { ...prev.featureFlags, ...payload } } : prev,
});
