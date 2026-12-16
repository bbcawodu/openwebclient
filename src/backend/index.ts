export type * from './types.ts';
export * from './contract.ts';
export {
  normalizeCatalogItem,
  quarantineCorruptCatalogItems,
  type QuarantineCatalogResult,
} from './dataSanitizer.ts';
export { mockMediaItem } from './__fixtures__/mediaItem.fixtures.ts';
export { createJsonHttpClient, type CreateJsonHttpClientOptions, type FetchLike, type HttpResponseLike } from './httpClient.ts';
export {
  HttpApiError,
  extractErrorStatus,
  fetchTextWithTimeout,
  isTerminalAuthFailure,
  type FetchTextOptions,
  type HttpApiErrorOptions,
} from './httpErrors.ts';
export {
  RETRYABLE_HTTP_STATUSES,
  computeBackoffDelayMs,
  parseRetryAfterMs,
  type BackoffOptions,
} from './httpRetry.ts';
export { createStreamingOttBackendAdapter } from './streamingOtt/index.ts';
export { createJellyfinBackendAdapter } from './jellyfin/index.ts';
export type { JellyfinAdminAndMetadataApi } from './jellyfin/adminAndMetadata.ts';
export {
  buildJellyfinSocketUrl,
  createJellyfinSocketClient,
  type JellyfinSocketClient,
  type JellyfinSocketMessage,
  type WebSocketLike,
} from './jellyfin/socketClient.ts';
export {
  createServerRegistry,
  type SavedServerProfile,
  type ServerPingResult,
  type ServerRegistry,
} from './serverRegistry.ts';
export { createInMemoryBackendAdapter } from './inMemory/index.ts';
export {
  DEFAULT_EPG,
  DEFAULT_LIVE_CHANNELS,
  DEFAULT_SEED_ITEMS,
  OPEN_REFERENCE_STREAMS,
  buildSampleWebVtt,
  type EpgProgram,
} from './seedData.ts';
