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
  fetchAppCertificate(options?: { forceRefresh?: boolean }): Promise<Uint8Array>;
  clearCertificateCache(): void;
  exchangeSpcForCkc(spcPayload: Uint8Array, contentId: string): Promise<Uint8Array>;
  resolveHdcpCap(hdcp: HdcpVersion): HdcpResolutionCap;
}

const DEFAULT_FAIRPLAY_CERT_TTL_MS = 6 * 60 * 60 * 1000;

/**
 * Safari FairPlay Streaming (FPS) certificate + SPC/CKC license exchange
 * controller with bounded cert TTL/rotation retry and HDCP 2.2 -> 1.4 resolution downgrade enforcement.
 */
export function createFairPlayController(options: {
  certificateUrl: string;
  licenseUrl: string;
  headers?: Record<string, string>;
  fetchImpl?: FairPlayFetchLike;
  certTtlMs?: number;
  now?: () => number;
}): FairPlayController {
  const {
    certificateUrl,
    licenseUrl,
    headers = {},
    fetchImpl,
    certTtlMs = DEFAULT_FAIRPLAY_CERT_TTL_MS,
    now = () => Date.now(),
  } = options;
  let cachedCert: Uint8Array | null = null;
  let certExpiresAtMs = 0;

  const doFetch: FairPlayFetchLike =
    fetchImpl ??
    ((u, init) => fetch(u, init as RequestInit));

  function clearCertificateCache(): void {
    cachedCert = null;
    certExpiresAtMs = 0;
  }

  async function fetchAppCertificate(opts: { forceRefresh?: boolean } = {}): Promise<Uint8Array> {
    if (!opts.forceRefresh && cachedCert && (certTtlMs <= 0 || now() < certExpiresAtMs)) {
      return cachedCert;
    }

    const res = await doFetch(certificateUrl, { method: 'GET', headers });
    if (!res.ok) throw new Error(`FairPlay certificate fetch failed (${res.status})`);

    cachedCert = new Uint8Array(await res.arrayBuffer());
    certExpiresAtMs = certTtlMs > 0 ? now() + certTtlMs : Number.POSITIVE_INFINITY;
    return cachedCert;
  }

  async function exchangeSpcForCkc(spcPayload: Uint8Array, contentId: string): Promise<Uint8Array> {
    const reqInit = {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream', 'X-FairPlay-Content-Id': contentId, ...headers },
      body: spcPayload,
    };
    let res = await doFetch(licenseUrl, reqInit);

    if (!res.ok && (res.status === 401 || res.status === 403 || res.status === 412)) {
      clearCertificateCache();
      await fetchAppCertificate({ forceRefresh: true }).catch(() => undefined);
      res = await doFetch(licenseUrl, reqInit);
    }

    if (!res.ok) throw new Error(`FairPlay CKC exchange failed (${res.status})`);
    return new Uint8Array(await res.arrayBuffer());
  }

  return Object.freeze({
    fetchAppCertificate,
    clearCertificateCache,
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
