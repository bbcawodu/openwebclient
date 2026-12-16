import type { BackendUser, JsonHttpRequest, ProfileRecord } from '@openwebclient/backend-contract/types';

/** Mutable OAuth token and active profile state shared across Streaming OTT adapter domains. */
export interface StreamingOttState {
  accessToken: string | null;
  refreshToken: string | null;
  activeProfileId: string | null;
  currentUser: BackendUser | null;
}

interface OttTokenResponse {
  access_token?: string;
  refresh_token?: string;
  account_id?: string;
  subscription_tier?: string;
}

interface OttDeviceCodeResponse {
  user_code?: string;
  device_code?: string;
  verification_uri?: string;
  expires_in?: number;
}

export function createStreamingOttAuthAndProfiles({
  request,
  state,
}: {
  request: JsonHttpRequest;
  state: StreamingOttState;
}) {
  return {
    auth: {
      getSession: () => ({
        authenticated: Boolean(state.accessToken),
        accessToken: state.accessToken,
        user: state.currentUser,
        activeProfileId: state.activeProfileId,
      }),
      async signInWithPassword({ email, password }: { email?: string; password?: string }) {
        const data = await request<OttTokenResponse>('POST', '/auth/v1/token', {
          auth: false,
          body: { grant_type: 'password', username: email, password },
        });

        state.accessToken = data.access_token ?? null;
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
        const data = await request<OttDeviceCodeResponse>('POST', '/auth/v1/device/code', {
          auth: false,
        });
        return {
          code: data.user_code ?? '',
          deviceCode: data.device_code ?? '',
          verificationUrl: data.verification_uri ?? '',
          expiresInSec: data.expires_in ?? 600,
        };
      },
      async pollDeviceCode(deviceCode: string) {
        const data = await request<OttTokenResponse>('POST', '/auth/v1/token', {
          auth: false,
          body: { grant_type: 'device_code', device_code: deviceCode },
        });

        state.accessToken = data.access_token ?? null;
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
        const data = await request<OttTokenResponse>('POST', '/auth/v1/token', {
          auth: false,
          body: { grant_type: 'refresh_token', refresh_token: state.refreshToken },
        });
        state.accessToken = data.access_token ?? null;
        return { authenticated: true, accessToken: state.accessToken };
      },
      async signOut() {
        let revokedUpstream = true;
        if (state.accessToken) {
          try {
            await request('POST', '/auth/v1/revoke', {
              body: { token: state.accessToken },
            });
          } catch {
            revokedUpstream = false;
          }
        }

        state.accessToken = null;
        state.refreshToken = null;
        state.activeProfileId = null;
        state.currentUser = null;
        return { authenticated: false, revokedUpstream };
      },
    },

    profiles: {
      async list(): Promise<ProfileRecord[]> {
        const data = await request<{ profiles?: ProfileRecord[] }>(
          'GET',
          '/accounts/v1/me/multiprofiles',
        );
        return Array.isArray(data?.profiles) ? data.profiles : [];
      },
      async select(profileId: string) {
        state.activeProfileId = profileId;
        await request(
          'POST',
          `/accounts/v1/me/multiprofiles/${encodeURIComponent(profileId)}/activate`,
        );
        return { activeProfileId: profileId };
      },
      async upsert(profile: ProfileRecord) {
        if (profile.id) {
          return request(
            'PATCH',
            `/accounts/v1/me/multiprofiles/${encodeURIComponent(profile.id)}`,
            { body: profile },
          );
        }
        return request('POST', '/accounts/v1/me/multiprofiles', { body: profile });
      },
      async remove(profileId: string) {
        await request(
          'DELETE',
          `/accounts/v1/me/multiprofiles/${encodeURIComponent(profileId)}`,
        );
        return { removed: profileId };
      },
    },
  };
}
