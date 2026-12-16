/** Root reactive store state schema shared across navigation, auth, catalog, playback, and settings. */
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
