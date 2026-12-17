import type { EventBus } from '@openwebclient/core/types';
import type { DeviceContext } from '@openwebclient/platform/types';
import { assertMediaBackendContract } from '@openwebclient/backend-contract/contract';
import { createJsonHttpClient, type FetchLike } from '@openwebclient/backend-contract/httpClient';
import { createJellyfinAdminAndMetadata } from './adminAndMetadata.ts';
export type { JellyfinAdminAndMetadataApi } from './adminAndMetadata.ts';
import { createJellyfinAuthAndProfiles, type JellyfinAdapterState } from './authAndProfiles.ts';
import {
  JELLYFIN_CAPABILITIES,
  buildJellyfinDeviceProfile,
} from './capabilities.ts';
import { createJellyfinCatalog } from './catalog.ts';
export { enrichJellyfinItem } from './catalog.ts';
import { createJellyfinEcosystem } from './ecosystem.ts';
import {
  createJellyfinSocketClient,
  type JellyfinSocketClient,
  type WebSocketLike,
} from './socketClient.ts';
import { createJellyfinUserDataAndPlayback } from './userDataAndPlayback.ts';

export {
  buildJellyfinSocketUrl,
  createJellyfinSocketClient,
  type JellyfinSocketClient,
  type WebSocketLike,
} from './socketClient.ts';
export {
  JELLYFIN_CAPABILITIES,
  buildJellyfinDeviceProfile,
} from './capabilities.ts';
export {
  extractDirectPlayDiagnostics,
  extractJellyfinSubtitleAssets,
  fetchJellyfinSkipSegments,
  type DirectPlayDiagnostics,
  type JellyfinMediaSource,
  type JellyfinMediaStream,
  type JellyfinSubtitleAssets,
} from './playbackMetadata.ts';

/** Connection, client-header, and transport DI options for `createJellyfinBackendAdapter`. */
export interface CreateJellyfinBackendOptions {
  serverUrl?: string;
  clientName?: string;
  deviceName?: string;
  deviceId?: string;
  version?: string;
  fetchImpl?: FetchLike | null;
  deviceContext?: Pick<DeviceContext, 'label' | 'playbackProfile'> | null;
}

export function createJellyfinBackendAdapter({
  serverUrl = 'http://localhost:8096',
  clientName = 'OpenClient Media',
  deviceName = 'Browser Client',
  deviceId = 'openclient-device-1',
  version = '0.1.0',
  fetchImpl = typeof fetch !== 'undefined' ? (u, init) => fetch(u, init) : null,
  deviceContext = null,
}: CreateJellyfinBackendOptions = {}) {
  const origin = String(serverUrl).replace(/\/+$/, '');
  const state: JellyfinAdapterState = { accessToken: null, userId: null, currentUser: null };

  function buildMediaBrowserAuthHeader(): string {
    const safe = (v: unknown) => String(v || '').replace(/"/g, '');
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
    catalog: createJellyfinCatalog({ request, state, origin }),
    ...createJellyfinUserDataAndPlayback({
      request,
      state,
      origin,
      buildDeviceProfile: () =>
        buildJellyfinDeviceProfile({ deviceContext, deviceName }),
    }),
    ...createJellyfinEcosystem({ request, state, origin }),
    ...createJellyfinAdminAndMetadata({ request, state }),
    connectSocket(opts: {
      eventBus?: EventBus | null;
      webSocketFactory?: (url: string) => WebSocketLike;
      accessToken?: string;
    } = {}): JellyfinSocketClient {
      return createJellyfinSocketClient({
        serverUrl: origin,
        accessToken: opts.accessToken ?? state.accessToken ?? '',
        deviceId,
        eventBus: opts.eventBus,
        webSocketFactory: opts.webSocketFactory,
      });
    },
  };

  return assertMediaBackendContract(adapter);
}
