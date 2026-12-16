import type { BackendUser, JsonHttpRequest, ProfileRecord } from '@openwebclient/backend-contract/types';

/** Mutable authentication session state shared across Jellyfin REST domain factories. */
export interface JellyfinAdapterState {
  accessToken: string | null;
  userId: string | null;
  currentUser: BackendUser | null;
}

interface JellyfinAuthResponse {
  AccessToken?: string;
  User?: { Id?: string; Name?: string; Policy?: { IsAdministrator?: boolean } };
}

export function createJellyfinAuthAndProfiles({
  request,
  state,
  origin,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
}) {
  const auth = {
    getSession: () => ({
      authenticated: Boolean(state.accessToken),
      accessToken: state.accessToken,
      user: state.currentUser,
      userId: state.userId,
      serverUrl: origin,
    }),
    async discoverServer() {
      return request('GET', '/System/Info/Public');
    },
    async signInWithPassword({
      username,
      email,
      password,
    }: { username?: string; email?: string; password?: string }) {
      const data = await request<JellyfinAuthResponse>('POST', '/Users/AuthenticateByName', {
        body: { Username: username || email, Pw: password },
      });

      state.accessToken = data.AccessToken ?? null;
      state.userId = data.User?.Id || 'jf-user-1';
      state.currentUser = {
        id: state.userId,
        name: data.User?.Name || username || email || 'User',
        isAdmin: Boolean(data.User?.Policy?.IsAdministrator),
      };

      return {
        authenticated: true,
        user: state.currentUser,
        accessToken: state.accessToken,
      };
    },
    async initiateQuickConnect() {
      const data = await request<{ Code?: string; Secret?: string }>(
        'POST',
        '/QuickConnect/Initiate',
      );
      return { code: data.Code ?? '', secret: data.Secret ?? '' };
    },
    async pollQuickConnect(secret: string) {
      const status = await request<{ Authenticated?: boolean }>('GET', '/QuickConnect/Connect', {
        query: { secret },
      });
      if (!status?.Authenticated) return { authenticated: false };

      const data = await request<JellyfinAuthResponse>(
        'POST',
        '/Users/AuthenticateWithQuickConnect',
        { body: { Secret: secret } },
      );

      state.accessToken = data.AccessToken ?? null;
      state.userId = data.User?.Id || 'jf-user-1';
      state.currentUser = {
        id: state.userId,
        name: data.User?.Name || 'QuickConnect User',
        isAdmin: Boolean(data.User?.Policy?.IsAdministrator),
      };

      return {
        authenticated: true,
        user: state.currentUser,
        accessToken: state.accessToken,
      };
    },
    async signOut() {
      let revokedUpstream = true;
      if (state.accessToken) {
        try {
          await request('POST', '/Sessions/Logout');
        } catch {
          revokedUpstream = false;
        }
      }

      state.accessToken = null;
      state.userId = null;
      state.currentUser = null;
      return { authenticated: false, revokedUpstream };
    },
  };

  const profiles = {
    async list(): Promise<ProfileRecord[]> {
      return state.currentUser
        ? [
            {
              id: state.currentUser.id,
              name: state.currentUser.name,
              maturity: 'Server Policy',
            },
          ]
        : [];
    },
    async select(profileId: string) {
      return { activeProfileId: profileId };
    },
    async upsert(profile: ProfileRecord) {
      return profile;
    },
    async remove(_profileId?: string) {
      throw new Error(
        'Jellyfin manages users via server accounts rather than sub-profiles.',
      );
    },
  };

  return { auth, profiles };
}
