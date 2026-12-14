/**
 * Framework-agnostic reactive primitives (signals + computed values + slice store)
 * written in plain JavaScript with zero external dependencies.
 */

export function createSignal(initialValue) {
  let value = initialValue;
  const listeners = new Set();

  function get() {
    return value;
  }

  function set(nextValue) {
    const resolved = typeof nextValue === 'function' ? nextValue(value) : nextValue;
    if (Object.is(resolved, value)) return value;
    const prev = value;
    value = resolved;
    for (const listener of listeners) {
      listener(value, prev);
    }
    return value;
  }

  function subscribe(listener, { immediate = false } = {}) {
    listeners.add(listener);
    if (immediate) listener(value, undefined);
    return () => listeners.delete(listener);
  }

  return Object.freeze({ get, set, subscribe });
}

export function createComputed(sources, computeFn) {
  const output = createSignal(computeFn(...sources.map((s) => s.get())));
  const unsubs = sources.map((source) =>
    source.subscribe(() => {
      output.set(computeFn(...sources.map((s) => s.get())));
    }),
  );

  return Object.freeze({
    get: output.get,
    subscribe: output.subscribe,
    dispose() {
      for (const unsub of unsubs) unsub();
    },
  });
}

/**
 * Default domain state covering full multi-client media app parity:
 * auth/session, multi-profile, catalog/series, watchlist, watch history,
 * playhead/up-next, settings, notifications, panels, errors, and feature flags.
 */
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

export function createReactiveStore({
  initialState = createDefaultClientState(),
  reducers = {},
  eventBus = null,
} = {}) {
  const stateSignal = createSignal(structuredClone(initialState));

  function getState() {
    return stateSignal.get();
  }

  function dispatch(actionOrType, payload) {
    const action =
      typeof actionOrType === 'string'
        ? { type: actionOrType, payload }
        : actionOrType;

    if (!action || typeof action.type !== 'string') {
      throw new Error('Action must include a string "type".');
    }

    const prevState = stateSignal.get();
    let nextState = prevState;

    const reducer = reducers[action.type];
    if (typeof reducer === 'function') {
      nextState = reducer(prevState, action.payload, action);
    } else if (action.type === 'STATE/PATCH' && action.payload && typeof action.payload === 'object') {
      nextState = { ...prevState, ...action.payload };
    } else if (action.type === 'WATCHLIST/TOGGLE' && action.payload?.id) {
      const exists = prevState.watchlist.some((item) => item.id === action.payload.id);
      nextState = {
        ...prevState,
        watchlist: exists
          ? prevState.watchlist.filter((item) => item.id !== action.payload.id)
          : [action.payload, ...prevState.watchlist],
      };
    } else if (action.type === 'HISTORY/RECORD' && action.payload?.id) {
      const filtered = prevState.watchHistory.filter((item) => item.id !== action.payload.id);
      nextState = {
        ...prevState,
        watchHistory: [{ ...action.payload, updatedAt: Date.now() }, ...filtered].slice(0, 50),
      };
    } else if (action.type === 'HISTORY/CLEAR') {
      nextState = { ...prevState, watchHistory: [] };
    } else if (action.type === 'SETTINGS/UPDATE' && action.payload) {
      nextState = {
        ...prevState,
        settings: { ...prevState.settings, ...action.payload },
      };
    } else if (action.type === 'PROFILE/SELECT') {
      nextState = {
        ...prevState,
        profiles: { ...prevState.profiles, activeProfileId: action.payload ?? null },
      };
    } else if (action.type === 'NOTIFICATION/PUSH' && action.payload) {
      const note = { id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...action.payload };
      nextState = { ...prevState, notifications: [...prevState.notifications, note] };
    } else if (action.type === 'NOTIFICATION/DISMISS') {
      nextState = {
        ...prevState,
        notifications: prevState.notifications.filter((n) => n.id !== action.payload),
      };
    } else if (action.type === 'PLAYHEAD/UPDATE' && action.payload) {
      nextState = {
        ...prevState,
        playhead: { ...prevState.playhead, ...action.payload },
      };
    } else if (action.type === 'ERROR/SET') {
      nextState = { ...prevState, activeError: action.payload ?? null };
    } else if (action.type === 'FLAGS/SET' && action.payload) {
      nextState = {
        ...prevState,
        featureFlags: { ...prevState.featureFlags, ...action.payload },
      };
    }

    stateSignal.set(nextState);
    if (eventBus) {
      eventBus.emit(`store:${action.type}`, { action, state: nextState });
    }
    return nextState;
  }

  function select(selectorFn, listener, { immediate = true } = {}) {
    let lastSelected = selectorFn(stateSignal.get());
    if (immediate) listener(lastSelected, undefined);
    return stateSignal.subscribe((next) => {
      const selected = selectorFn(next);
      if (!Object.is(selected, lastSelected)) {
        const prev = lastSelected;
        lastSelected = selected;
        listener(selected, prev);
      }
    });
  }

  return Object.freeze({
    getState,
    dispatch,
    select,
    subscribe: stateSignal.subscribe,
  });
}
