import type { EpgProgram } from '../seedData.ts';
import type { BackendUser, MediaItem, ProfileRecord } from '../types.ts';

/** Mutable local state container shared across all domains of the in-memory DI backend. */
export interface InMemoryStore {
  isJellyfin: boolean;
  catalogItems: MediaItem[];
  liveChannels: MediaItem[];
  guidePrograms: EpgProgram[];
  session: {
    authenticated: boolean;
    user: BackendUser & { name: string };
    activeProfileId: string;
  };
  profiles: ProfileRecord[];
  watchlistIds: Set<string>;
  playedIds: Set<string>;
  watchHistory: MediaItem[];
  ratings: Map<string, number>;
  playlists: Array<{ id: string; name: string; itemIds: string[] }>;
  timers: Array<{ id: string; programId?: string; channelId?: string; name?: string; status: string }>;
  syncGroups: Array<{ id: string; name: string; members: string[]; state: string; positionSec: number }>;
  remoteSessions: Array<{ id: string; deviceName: string; client: string; nowPlaying: string | null }>;
  libraryRefreshCount: number;
}

export function createInMemoryAuthAndProfiles(store: InMemoryStore) {
  return {
    auth: {
      getSession: () => ({ ...store.session }),
      async signInWithPassword({ username, email }: { username?: string; email?: string; password?: string } = {}) {
        store.session = {
          ...store.session,
          authenticated: true,
          user: {
            ...store.session.user,
            name: username || email || store.session.user.name,
          },
        };
        return { authenticated: true, user: store.session.user };
      },
      async initiateQuickConnect() {
        return { code: '842-917', secret: 'qc-local-secret' };
      },
      async pollQuickConnect(_secret?: string) {
        store.session = { ...store.session, authenticated: true };
        return { authenticated: true, user: store.session.user };
      },
      async initiateDeviceCode() {
        return {
          code: 'OPEN-4821',
          deviceCode: 'dev-4821',
          verificationUrl: 'https://activate.example.com',
        };
      },
      async pollDeviceCode(_deviceCode?: string) {
        store.session = { ...store.session, authenticated: true };
        return { authenticated: true, user: store.session.user };
      },
      async signOut() {
        store.session = { ...store.session, authenticated: false };
        return { authenticated: false };
      },
    },

    profiles: {
      async list() {
        return store.profiles.slice();
      },
      async select(profileId: string) {
        store.session = { ...store.session, activeProfileId: profileId };
        return { activeProfileId: profileId };
      },
      async upsert(profile: ProfileRecord) {
        const idx = store.profiles.findIndex((p) => p.id === profile.id);
        if (idx >= 0) {
          const updated = { ...store.profiles[idx], ...profile };
          store.profiles[idx] = updated;
          return updated;
        }

        const created: ProfileRecord = {
          id: `profile-${store.profiles.length + 1}`,
          maturity: 'Standard',
          ...profile,
        };
        store.profiles.push(created);
        return created;
      },
      async remove(profileId: string) {
        const idx = store.profiles.findIndex((p) => p.id === profileId);
        if (idx >= 0) store.profiles.splice(idx, 1);
        return { removed: profileId };
      },
    },
  };
}
