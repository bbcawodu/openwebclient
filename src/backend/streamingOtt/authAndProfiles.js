export function createStreamingOttAuthAndProfiles({ request, state }) {
  return {
    auth: {
      getSession: () => ({
        authenticated: Boolean(state.accessToken),
        accessToken: state.accessToken,
        user: state.currentUser,
        activeProfileId: state.activeProfileId,
      }),
      async signInWithPassword({ email, password }) {
        const data = await request('POST', '/auth/v1/token', {
          auth: false,
          body: { grant_type: 'password', username: email, password },
        });
        state.accessToken = data.access_token;
        state.refreshToken = data.refresh_token ?? null;
        state.currentUser = {
          id: data.account_id || 'acct-1',
          email,
          plan: data.subscription_tier || 'premium',
          isAdmin: false,
        };
        return {
          authenticated: true,
          user: state.currentUser,
          accessToken: state.accessToken,
        };
      },
      async initiateDeviceCode() {
        const data = await request('POST', '/auth/v1/device/code', { auth: false });
        return {
          code: data.user_code,
          deviceCode: data.device_code,
          verificationUrl: data.verification_uri,
          expiresInSec: data.expires_in ?? 600,
        };
      },
      async pollDeviceCode(deviceCode) {
        const data = await request('POST', '/auth/v1/token', {
          auth: false,
          body: { grant_type: 'device_code', device_code: deviceCode },
        });
        state.accessToken = data.access_token;
        state.refreshToken = data.refresh_token ?? null;
        state.currentUser = {
          id: data.account_id || 'acct-1',
          plan: data.subscription_tier || 'premium',
          isAdmin: false,
        };
        return {
          authenticated: true,
          user: state.currentUser,
          accessToken: state.accessToken,
        };
      },
      async refreshSession() {
        const data = await request('POST', '/auth/v1/token', {
          auth: false,
          body: { grant_type: 'refresh_token', refresh_token: state.refreshToken },
        });
        state.accessToken = data.access_token;
        return { authenticated: true, accessToken: state.accessToken };
      },
      async signOut() {
        if (state.accessToken) {
          await request('POST', '/auth/v1/revoke', {
            body: { token: state.accessToken },
          }).catch(() => {});
        }
        state.accessToken = null;
        state.refreshToken = null;
        state.activeProfileId = null;
        state.currentUser = null;
        return { authenticated: false };
      },
    },

    profiles: {
      async list() {
        const data = await request('GET', '/accounts/v1/me/multiprofiles');
        return Array.isArray(data?.profiles) ? data.profiles : [];
      },
      async select(profileId) {
        state.activeProfileId = profileId;
        await request(
          'POST',
          `/accounts/v1/me/multiprofiles/${encodeURIComponent(profileId)}/activate`,
        );
        return { activeProfileId: profileId };
      },
      async upsert(profile) {
        if (profile.id) {
          return request(
            'PATCH',
            `/accounts/v1/me/multiprofiles/${encodeURIComponent(profile.id)}`,
            { body: profile },
          );
        }
        return request('POST', '/accounts/v1/me/multiprofiles', { body: profile });
      },
      async remove(profileId) {
        await request(
          'DELETE',
          `/accounts/v1/me/multiprofiles/${encodeURIComponent(profileId)}`,
        );
        return { removed: profileId };
      },
    },
  };
}
