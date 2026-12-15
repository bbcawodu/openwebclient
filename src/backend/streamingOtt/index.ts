import type { DeviceContext } from '../../platform/types.ts';
import {
  assertMediaBackendContract,
  createCapabilityMap,
} from '../contract.ts';
import { createJsonHttpClient, type FetchLike } from '../httpClient.ts';
import {
  createStreamingOttAuthAndProfiles,
  type StreamingOttState,
} from './authAndProfiles.ts';
import { createStreamingOttCatalogAndUserData } from './catalogAndUserData.ts';
import { createStreamingOttPlaybackAndEcosystem } from './playbackAndEcosystem.ts';

/** Base URL, client ID, and transport DI options for `createStreamingOttBackendAdapter`. */
export interface CreateStreamingOttBackendOptions {
  baseUrl?: string;
  clientId?: string;
  fetchImpl?: FetchLike | null;
  deviceContext?: Pick<DeviceContext, 'targetId' | 'playbackProfile'> | null;
}

export function createStreamingOttBackendAdapter({
  baseUrl = 'https://api.ott.example.com',
  clientId = 'openclient-web',
  fetchImpl = typeof fetch !== 'undefined' ? (u, init) => fetch(u, init) : null,
  deviceContext = null,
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
      } catch {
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
