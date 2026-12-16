import {
  createInMemoryBackendAdapter,
  type ProfileRecord,
} from '../src/index.ts';
import type { WorkbenchSampleItem } from './sampleItems.ts';

/** Resolved catalog, profile, and metadata snapshot loaded from the active workbench DI backend. */
export interface WorkbenchBackendSnapshot {
  readonly flavor: 'jellyfin' | 'ott';
  readonly backendId: string;
  readonly label: string;
  readonly items: ReadonlyArray<WorkbenchSampleItem>;
  readonly profiles: ReadonlyArray<ProfileRecord>;
  readonly capabilitiesSummary: string;
}

const JELLYFIN_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze([
  {
    id: 'jf-1',
    title: 'Orbital Mechanics Documentary (4K DirectPlay)',
    kind: 'JELLYFIN LIBRARY',
    rating: 'PG',
    year: 2026,
    durationSec: 3600,
    durationLabel: '60m',
    synopsis:
      'Self-hosted Jellyfin DirectPlay showcase with MPEG-DASH ABR, WebVTT subtitles, QuickConnect pairing, and skip-intro cues.',
    skipSegments: [{ label: 'Intro', startSec: 15, endSec: 65 }],
  },
  {
    id: 'jf-2',
    title: 'Distributed Systems Lecture Archive',
    kind: 'SERIES',
    rating: 'G',
    year: 2026,
    durationSec: 2400,
    durationLabel: '40m',
    synopsis: 'Self-hosted media collection with SyncPlay watch rooms, DVR timers, and multi-library browsing.',
  },
  {
    id: 'jf-3',
    title: 'HDHomeRun Live Broadcast Feed',
    kind: 'LIVE',
    rating: 'NR',
    year: 2026,
    durationSec: 0,
    durationLabel: 'LIVE',
    isLive: true,
    synopsis: 'Simulated Jellyfin Live TV & EPG tuner stream with live-edge jump and DVR scheduling.',
  },
  {
    id: 'jf-4',
    title: 'Deep Ocean Hydrothermal Vents (Remux)',
    kind: 'DOCUMENTARY',
    rating: 'PG',
    year: 2025,
    durationSec: 3120,
    durationLabel: '52m',
    synopsis: 'Reference 4K HDR showcase for adaptive bitrate and Jellyfin server telemetry inspection.',
  },
]);

const OTT_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze([
  {
    id: 'ott-1',
    title: 'Golden Requiem: Simulcast Premiere',
    kind: 'SIMULCAST ORIGINAL',
    rating: 'TV-14',
    year: 2026,
    durationSec: 1440,
    durationLabel: '24m',
    synopsis:
      'Streaming OTT / SVOD premiere demonstrating JWT bearer auth, single-flight 401 refresh, concurrency leases, and ad-break gates.',
    skipSegments: [{ label: 'Opening', startSec: 10, endSec: 90 }],
  },
  {
    id: 'ott-2',
    title: 'Neo-Naples Drift Chronicles',
    kind: 'ANIME SERIES',
    rating: 'TV-14',
    year: 2026,
    durationSec: 1500,
    durationLabel: '25m',
    synopsis: 'High-bitrate OTT simulcast rail with multi-profile maturity gating and watch-history checkpoints.',
  },
  {
    id: 'ott-3',
    title: 'Passione Live Esports Arena',
    kind: 'LIVE',
    rating: 'TV-PG',
    year: 2026,
    durationSec: 0,
    durationLabel: 'LIVE',
    isLive: true,
    synopsis: 'Low-latency live OTT event channel with SSAI mid-roll ad-break telemetry.',
  },
  {
    id: 'ott-4',
    title: 'Velvet Horizon — Director Cut',
    kind: 'FEATURE',
    rating: 'PG-13',
    year: 2025,
    durationSec: 6900,
    durationLabel: '115m',
    synopsis: 'SVOD catalog feature exercising entitlement paywall checks and Widevine/PlayReady DRM profiles.',
  },
]);

/** Loads a live DI backend snapshot (`jellyfin` or `ott`) so switching sources visibly swaps catalog and capabilities. */
export async function loadWorkbenchBackendSnapshot(
  flavor: string,
): Promise<WorkbenchBackendSnapshot> {
  const normalized: 'jellyfin' | 'ott' = flavor === 'ott' ? 'ott' : 'jellyfin';
  const seed = normalized === 'jellyfin' ? JELLYFIN_ITEMS : OTT_ITEMS;
  const adapter = createInMemoryBackendAdapter({
    flavor: normalized === 'jellyfin' ? 'jellyfin' : 'streaming-ott',
    items: seed,
  });

  const profiles = await adapter.profiles.list();
  const capabilitiesSummary =
    normalized === 'jellyfin'
      ? 'Jellyfin Server DI · QuickConnect · DirectPlay · SyncPlay · Live TV'
      : 'Streaming OTT DI · SVOD Leases · Multi-Profile · SSAI Ads · Device PIN';

  return Object.freeze({
    flavor: normalized,
    backendId: adapter.id,
    label: adapter.label,
    items: seed,
    profiles: profiles.length > 0 ? profiles : [{ id: 'p-1', name: 'Primary', maturity: 'All Ages' }],
    capabilitiesSummary,
  });
}
