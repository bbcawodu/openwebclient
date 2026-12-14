import {
  assertMediaBackendContract,
  createCapabilityMap,
} from '../contract.js';
import { createJsonHttpClient } from '../httpClient.js';
import { createStreamingOttAuthAndProfiles } from './authAndProfiles.js';
import { createStreamingOttCatalogAndUserData } from './catalogAndUserData.js';
import { createStreamingOttPlaybackAndEcosystem } from './playbackAndEcosystem.js';

export function createStreamingOttBackendAdapter({
  baseUrl = 'https://api.ott.example.com',
  clientId = 'openclient-web',
  fetchImpl = typeof fetch !== 'undefined' ? fetch : null,
  deviceContext = null,
} = {}) {
  const origin = String(baseUrl).replace(/\/+$/, '');
  const state = {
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
  });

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
    ...createStreamingOttAuthAndProfiles({ request, state }),
    ...createStreamingOttCatalogAndUserData({ request }),
    ...createStreamingOttPlaybackAndEcosystem({ request, deviceContext }),
  };

  return assertMediaBackendContract(adapter);
}
