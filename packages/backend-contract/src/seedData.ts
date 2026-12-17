import type { RawMediaItemInput } from './contract.ts';
import { ANCHOR_SEED_ITEMS } from './__fixtures__/anchorSeedItems.ts';
import { EXPANDED_DEMO_CATALOG } from './__fixtures__/expandedDemoCatalog.ts';

export {
  DEFAULT_EPG,
  DEFAULT_LIVE_CHANNELS,
  LIVE_IPTV_STREAMS,
  OPEN_REFERENCE_STREAMS,
  OPEN_REFERENCE_STREAM_CATALOG,
  buildSampleWebVtt,
  type EpgProgram,
} from './streamCatalog.ts';

/** Open-source & public-domain 108-item multi-genre demo catalog for UI/UX, load testing, and client demos. */
export const DEFAULT_SEED_ITEMS: ReadonlyArray<RawMediaItemInput> = Object.freeze([
  ...ANCHOR_SEED_ITEMS,
  ...EXPANDED_DEMO_CATALOG,
]);
