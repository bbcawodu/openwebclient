export function createInMemoryAuthAndProfiles(store) {
  return {
    auth: {
      getSession: () => ({ ...store.session }),
      async signInWithPassword({ username, email }) {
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
      async pollQuickConnect() {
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
      async pollDeviceCode() {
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
      async select(profileId) {
        store.session = { ...store.session, activeProfileId: profileId };
        return { activeProfileId: profileId };
      },
      async upsert(profile) {
        const idx = store.profiles.findIndex((p) => p.id === profile.id);
        if (idx >= 0) {
          store.profiles[idx] = { ...store.profiles[idx], ...profile };
          return store.profiles[idx];
        }
        const created = {
          id: `profile-${store.profiles.length + 1}`,
          maturity: 'Standard',
          ...profile,
        };
        store.profiles.push(created);
        return created;
      },
      async remove(profileId) {
        const idx = store.profiles.findIndex((p) => p.id === profileId);
        if (idx >= 0) store.profiles.splice(idx, 1);
        return { removed: profileId };
      },
    },
  };
}
