import { assertMediaBackendContract } from '../contract.js';
import { createJsonHttpClient } from '../httpClient.js';
import { createJellyfinAuthAndProfiles } from './authAndProfiles.js';
import {
  JELLYFIN_CAPABILITIES,
  buildJellyfinDeviceProfile,
} from './capabilities.js';
import { createJellyfinCatalog } from './catalog.js';
import { createJellyfinEcosystem } from './ecosystem.js';
import { createJellyfinUserDataAndPlayback } from './userDataAndPlayback.js';

export function createJellyfinBackendAdapter({
  serverUrl = 'http://localhost:8096',
  clientName = 'OpenClient Media',
  deviceName = 'Browser Client',
  deviceId = 'openclient-device-1',
  version = '0.1.0',
  fetchImpl = typeof fetch !== 'undefined' ? fetch : null,
  deviceContext = null,
} = {}) {
  const origin = String(serverUrl).replace(/\/+$/, '');
  const state = { accessToken: null, userId: null, currentUser: null };

  function buildMediaBrowserAuthHeader() {
    const safe = (v) => String(v || '').replace(/"/g, '');
    const parts = [
      `Client="${safe(clientName)}"`,
      `Device="${safe(deviceContext?.label || deviceName)}"`,
      `DeviceId="${safe(deviceId)}"`,
      `Version="${safe(version)}"`,
    ];
    if (state.accessToken) {
      parts.push(`Token="${safe(state.accessToken)}"`);
    }
    return `MediaBrowser ${parts.join(', ')}`;
  }

  const request = createJsonHttpClient({
    origin,
    fetchImpl,
    errorPrefix: 'JELLYFIN',
    getHeaders: () => ({ authorization: buildMediaBrowserAuthHeader() }),
  });

  const adapter = {
    id: 'jellyfin',
    label: 'Jellyfin Media Server API',
    buildAuthHeader: buildMediaBrowserAuthHeader,
    capabilities: JELLYFIN_CAPABILITIES,
    ...createJellyfinAuthAndProfiles({ request, state, origin }),
    catalog: createJellyfinCatalog({ request, state }),
    ...createJellyfinUserDataAndPlayback({
      request,
      state,
      origin,
      buildDeviceProfile: () =>
        buildJellyfinDeviceProfile({ deviceContext, deviceName }),
    }),
    ...createJellyfinEcosystem({ request, state, origin }),
  };

  return assertMediaBackendContract(adapter);
}
