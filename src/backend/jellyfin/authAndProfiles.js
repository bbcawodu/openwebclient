export function createJellyfinAuthAndProfiles({ request, state, origin }) {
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
    async signInWithPassword({ username, email, password }) {
      const data = await request('POST', '/Users/AuthenticateByName', {
        body: { Username: username || email, Pw: password },
      });
      state.accessToken = data.AccessToken;
      state.userId = data.User?.Id || 'jf-user-1';
      state.currentUser = {
        id: state.userId,
        name: data.User?.Name || username || email,
        isAdmin: Boolean(data.User?.Policy?.IsAdministrator),
      };
      return {
        authenticated: true,
        user: state.currentUser,
        accessToken: state.accessToken,
      };
    },
    async initiateQuickConnect() {
      const data = await request('POST', '/QuickConnect/Initiate');
      return { code: data.Code, secret: data.Secret };
    },
    async pollQuickConnect(secret) {
      const status = await request('GET', '/QuickConnect/Connect', {
        query: { secret },
      });
      if (!status?.Authenticated) return { authenticated: false };
      const data = await request('POST', '/Users/AuthenticateWithQuickConnect', {
        body: { Secret: secret },
      });
      state.accessToken = data.AccessToken;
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
      if (state.accessToken) {
        await request('POST', '/Sessions/Logout').catch(() => {});
      }
      state.accessToken = null;
      state.userId = null;
      state.currentUser = null;
      return { authenticated: false };
    },
  };

  const profiles = {
    async list() {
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
    async select(profileId) {
      return { activeProfileId: profileId };
    },
    async upsert(profile) {
      return profile;
    },
    async remove() {
      throw new Error(
        'Jellyfin manages users via server accounts rather than sub-profiles.',
      );
    },
  };

  return { auth, profiles };
}
