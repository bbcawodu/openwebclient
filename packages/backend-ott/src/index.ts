import type { DeviceContext } from '@openwebclient/platform/types';
import {
  assertMediaBackendContract,
  createCapabilityMap,
} from '@openwebclient/backend-contract/contract';
import { createJsonHttpClient, type FetchLike } from '@openwebclient/backend-contract/httpClient';
import { isTerminalAuthFailure } from '@openwebclient/backend-contract/httpErrors';
import {
  createStreamingOttAuthAndProfiles,
  type StreamingOttState,
} from './authAndProfiles.ts';
import { createStreamingOttCatalogAndUserData } from './catalogAndUserData.ts';
import { createStreamingOttPlaybackAndEcosystem } from './playbackAndEcosystem.ts';

/** Base URL, client ID, session-expiry callback, and transport DI options for `createStreamingOttBackendAdapter`. */
export interface CreateStreamingOttBackendOptions {
  baseUrl?: string;
  clientId?: string;
  fetchImpl?: FetchLike | null;
  deviceContext?: Pick<DeviceContext, 'targetId' | 'playbackProfile'> | null;
  onSessionExpired?: (() => void) | null;
}

export function createStreamingOttBackendAdapter({
  baseUrl = 'https://api.ott.example.com',
  clientId = 'openclient-web',
  fetchImpl = typeof fetch !== 'undefined' ? (u, init) => fetch(u, init) : null,
  deviceContext = null,
  onSessionExpired = null,
}: CreateStreamingOttBackendOptions = {}) {
  const origin = String(baseUrl).replace(/\/+$/, '');
  const state: StreamingOttState = {
    accessToken: null,
    refreshToken: null,
    activeProfileId: null,
    currentUser: null,
  };

  const request = createJsonHttpClient({
    origin,
    fetchImpl,
    errorPrefix: 'OTT',
    getHeaders: ({ auth }) => ({
      'x-client-id': clientId,
      'x-device-target': deviceContext?.targetId ?? 'desktop-web',
      ...(auth && state.accessToken
        ? { authorization: `Bearer ${state.accessToken}` }
        : {}),
      ...(state.activeProfileId ? { 'x-profile-id': state.activeProfileId } : {}),
    }),
    onUnauthorized: async () => {
      if (!state.refreshToken) return false;
      try {
        await authAndProfiles.auth.refreshSession();
        return Boolean(state.accessToken);
      } catch (err: unknown) {
        if (isTerminalAuthFailure(err)) {
          state.accessToken = null;
          state.refreshToken = null;
          state.activeProfileId = null;
          state.currentUser = null;
          onSessionExpired?.();
        }
        return false;
      }
    },
  });

  const authAndProfiles = createStreamingOttAuthAndProfiles({ request, state });

  const adapter = {
    id: 'streaming-ott',
    label: 'Streaming OTT / SVOD Backend API',
    capabilities: createCapabilityMap({
      emailPasswordAuth: true,
      devicePinAuth: true,
      qrPairing: true,
      quickConnect: false,
      multiProfile: true,
      multiLibrary: false,
      directPlayTranscode: false,
      liveTvEpg: true,
      dvrTimers: false,
      syncPlay: false,
      remoteCast: false,
      offlineDownloads: true,
      audioQueue: false,
      collections: true,
      playlists: true,
      concurrentStreamLease: true,
      adBreaks: true,
      markPlayed: true,
      reviewsAndRatings: true,
      serverAdmin: false,
    }),
    ...authAndProfiles,
    ...createStreamingOttCatalogAndUserData({ request }),
    ...createStreamingOttPlaybackAndEcosystem({ request, deviceContext }),
  };

  return assertMediaBackendContract(adapter);
}
