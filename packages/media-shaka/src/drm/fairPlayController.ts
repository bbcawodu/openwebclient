import type { PersistedStorage } from '@openwebclient/core/web/persistedStorage';

export type HdcpVersion = 'hdcp-2.2' | 'hdcp-1.4' | 'none';

/** Video height (px) and bitrate (Kbps) cap enforced for a detected HDCP output tier. */
export interface HdcpResolutionCap {
  readonly hdcp: HdcpVersion;
  readonly maxHeight: number;
  readonly maxBitrateKbps: number;
  readonly downgraded: boolean;
}

export function resolveHdcpResolutionCap(hdcp: HdcpVersion): HdcpResolutionCap {
  if (hdcp === 'hdcp-2.2') {
    return Object.freeze({ hdcp, maxHeight: 2160, maxBitrateKbps: 25000, downgraded: false });
  }
  if (hdcp === 'hdcp-1.4') {
    return Object.freeze({ hdcp, maxHeight: 1080, maxBitrateKbps: 8000, downgraded: true });
  }
  return Object.freeze({ hdcp, maxHeight: 720, maxBitrateKbps: 3500, downgraded: true });
}

export function extractFairPlayContentId(skdUri: string): string {
  return String(skdUri || '').replace(/^skd:\/\//i, '').trim();
}

/** Binary fetch interface for FairPlay application certificate and CKC license requests. */
export interface FairPlayFetchLike {
  (url: string, init?: { method?: string; headers?: Record<string, string>; body?: Uint8Array | string }): Promise<{
    ok: boolean;
    status: number;
    arrayBuffer(): Promise<ArrayBuffer>;
  }>;
}

/** Safari FairPlay Streaming (FPS) controller for certificate, SPC/CKC, and HDCP caps. */
export interface FairPlayController {
  fetchAppCertificate(): Promise<Uint8Array>;
  exchangeSpcForCkc(spcPayload: Uint8Array, contentId: string): Promise<Uint8Array>;
  resolveHdcpCap(hdcp: HdcpVersion): HdcpResolutionCap;
}

/**
 * Safari FairPlay Streaming (FPS) certificate + SPC/CKC license exchange
 * controller with HDCP 2.2 -> 1.4 resolution downgrade enforcement.
 */
export function createFairPlayController(options: {
  certificateUrl: string;
  licenseUrl: string;
  headers?: Record<string, string>;
  fetchImpl?: FairPlayFetchLike;
}): FairPlayController {
  const { certificateUrl, licenseUrl, headers = {}, fetchImpl } = options;
  let cachedCert: Uint8Array | null = null;

  const doFetch: FairPlayFetchLike =
    fetchImpl ??
    ((u, init) => fetch(u, init as RequestInit));

  async function fetchAppCertificate(): Promise<Uint8Array> {
    if (cachedCert) return cachedCert;
    const res = await doFetch(certificateUrl, { method: 'GET', headers });
    if (!res.ok) throw new Error(`FairPlay certificate fetch failed (${res.status})`);
    cachedCert = new Uint8Array(await res.arrayBuffer());
    return cachedCert;
  }

  async function exchangeSpcForCkc(spcPayload: Uint8Array, contentId: string): Promise<Uint8Array> {
    const res = await doFetch(licenseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream', 'X-FairPlay-Content-Id': contentId, ...headers },
      body: spcPayload,
    });
    if (!res.ok) throw new Error(`FairPlay CKC exchange failed (${res.status})`);
    return new Uint8Array(await res.arrayBuffer());
  }

  return Object.freeze({
    fetchAppCertificate,
    exchangeSpcForCkc,
    resolveHdcpCap: resolveHdcpResolutionCap,
  });
}

/** Persisted EME `persistent-license` session entry tracked with an epoch ms expiry. */
export interface OfflineLicenseRecord {
  readonly itemId: string;
  readonly sessionId: string;
  readonly keySystem: string;
  readonly expiresAtMs: number;
}

/** Store managing offline DRM license persistence, expiry pruning, and revocation. */
export interface OfflineLicenseManager {
  saveLicense(record: OfflineLicenseRecord): void;
  getLicense(itemId: string): OfflineLicenseRecord | null;
  listActiveLicenses(nowMs?: number): ReadonlyArray<OfflineLicenseRecord>;
  revokeLicense(itemId: string): boolean;
}

const STORAGE_KEY = 'drm:offline-licenses';

/** Persists EME `persistent-license` session IDs with expiration pruning. */
export function createOfflineLicenseManager(options: {
  storage?: PersistedStorage | null;
} = {}): OfflineLicenseManager {
  const { storage = null } = options;
  const records = new Map<string, OfflineLicenseRecord>();
  const initial = storage?.get<OfflineLicenseRecord[]>(STORAGE_KEY, []) ?? [];
  for (const r of initial) {
    if (r?.itemId && r?.sessionId) records.set(r.itemId, r);
  }

  function persist(): void {
    storage?.set(STORAGE_KEY, [...records.values()]);
  }

  return Object.freeze({
    saveLicense(record: OfflineLicenseRecord) {
      records.set(record.itemId, Object.freeze({ ...record }));
      persist();
    },
    getLicense(itemId: string) {
      const rec = records.get(itemId) ?? null;
      if (rec && rec.expiresAtMs <= Date.now()) {
        records.delete(itemId);
        persist();
        return null;
      }
      return rec;
    },
    listActiveLicenses(nowMs = Date.now()) {
      return Object.freeze([...records.values()].filter((r) => r.expiresAtMs > nowMs));
    },
    revokeLicense(itemId: string) {
      const existed = records.delete(itemId);
      if (existed) persist();
      return existed;
    },
  });
}
