export * from './contract.js';
export { createStreamingOttBackendAdapter } from './streamingOtt/index.js';
export { createJellyfinBackendAdapter } from './jellyfin/index.js';
export { createInMemoryBackendAdapter } from './inMemory/index.js';
export {
  DEFAULT_EPG,
  DEFAULT_LIVE_CHANNELS,
  DEFAULT_SEED_ITEMS,
} from './seedData.js';
