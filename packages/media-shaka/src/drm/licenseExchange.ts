import type { EventBus } from '@openwebclient/core/types';

/** Standard EME key system identifiers supported across desktop, mobile, and CTV clients. */
export const DRM_KEY_SYSTEMS = Object.freeze({
  WIDEVINE: 'com.widevine.alpha',
  PLAYREADY: 'com.microsoft.playready',
  FAIRPLAY: 'com.apple.fps.1_0',
} as const);

/** Minimal EME `MediaKeySession` contract for license challenge and status updates. */
export interface DrmKeySessionLike {
  keyStatuses?: { forEach?(cb: (status: string) => void): void };
  addEventListener?(type: string, listener: (ev: { message?: ArrayBuffer }) => void): void;
  generateRequest(initDataType: string, initData: BufferSource): Promise<void>;
  update(response: BufferSource): Promise<void>;
  close?(): Promise<void>;
}

/** Minimal EME `MediaKeys` factory creating individual license key sessions. */
export interface MediaKeysLike {
  createSession(): DrmKeySessionLike;
}

/** Minimal EME `MediaKeySystemAccess` handle resolving a `MediaKeys` instance. */
export interface MediaKeySystemAccessLike {
  createMediaKeys(): Promise<MediaKeysLike>;
}

/** Structural subset of `navigator` exposing EME key-system capability probing. */
export interface DrmNavigatorLike {
  requestMediaKeySystemAccess?(
    keySystem: string,
    supportedConfigurations: unknown[],
  ): Promise<MediaKeySystemAccessLike>;
}

/** Fetch signature used to POST binary EME license challenges and read raw responses. */
export interface DrmFetchLike {
  (url: string, init?: { method?: string; headers?: Record<string, string>; body?: ArrayBuffer }): Promise<{
    ok: boolean; status: number; headers?: { get?(name: string): string | null }; arrayBuffer(): Promise<ArrayBuffer>;
  }>;
}

/** Detects Smart TV cold-boot RTC clock skew (> thresholdMs) from an HTTP `Date` response header. */
export function detectClockSkewMs(
  serverDateHeader: string | null | undefined,
  localNowMs = Date.now(),
  thresholdMs = 60_000,
): { skewed: boolean; skewMs: number } {
  if (!serverDateHeader) return { skewed: false, skewMs: 0 };
  const serverMs = Date.parse(serverDateHeader);
  if (!Number.isFinite(serverMs)) return { skewed: false, skewMs: 0 };

  const skewMs = serverMs - localNowMs;
  return { skewed: Math.abs(skewMs) > thresholdMs, skewMs };
}

/** Error subtype carrying a machine-readable DRM fault code (e.g. `DRM_UNSUPPORTED`). */
export interface CodedError extends Error {
  code?: string;
}

export async function exchangeDrmLicense({
  session,
  messagePayload,
  licenseUrl,
  licenseHeaders,
  fetchImpl,
  activeKeySystem,
  eventBus,
}: {
  session: DrmKeySessionLike;
  messagePayload: ArrayBuffer | undefined;
  licenseUrl?: string;
  licenseHeaders?: Record<string, string>;
  fetchImpl?: DrmFetchLike | null;
  activeKeySystem: string | null;
  eventBus?: EventBus | null;
}): Promise<void> {
  if (!licenseUrl || typeof fetchImpl !== 'function') {
    throw new Error('DRM license acquisition requires licenseUrl and fetchImpl.');
  }

  const res = await fetchImpl(licenseUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/octet-stream', ...licenseHeaders },
    body: messagePayload,
  });

  const skew = detectClockSkewMs(res.headers?.get?.('date'));
  if (skew.skewed) {
    eventBus?.emit('drm:clock-skew-detected', { keySystem: activeKeySystem, skewMs: skew.skewMs });
  }

  if (!res.ok) {
    const err = new Error(`DRM license request failed (${res.status})`) as CodedError;
    err.code = `DRM_LICENSE_HTTP_${res.status}`;
    throw err;
  }

  const licenseBuf = await res.arrayBuffer();
  await session.update(licenseBuf);
  if (eventBus) eventBus.emit('drm:license-updated', { keySystem: activeKeySystem });
}

export function emitDrmKeyStatuses({
  session,
  activeKeySystem,
  eventBus,
}: {
  session: DrmKeySessionLike;
  activeKeySystem: string | null;
  eventBus?: EventBus | null;
}): void {
  const statuses: string[] = [];
  if (session.keyStatuses && typeof session.keyStatuses.forEach === 'function') {
    session.keyStatuses.forEach((status) => statuses.push(status));
  }
  if (!eventBus) return;

  if (statuses.includes('output-restricted')) {
    eventBus.emit('drm:error', {
      code: 'DRM_OUTPUT_RESTRICTED',
      message: 'HDCP output restriction blocked protected playback.',
    });
  } else if (statuses.includes('expired')) {
    eventBus.emit('drm:error', {
      code: 'DRM_LICENSE_EXPIRED',
      message: 'DRM license expired; re-acquisition required.',
    });
  } else {
    eventBus.emit('drm:key-status', { keySystem: activeKeySystem, statuses });
  }
}

/** Races an EME session/keys teardown promise against a bounded timeout so hung TEE handles never deadlock. */
export function raceBoundedTeardown(promise: Promise<unknown>, timeoutMs: number): Promise<void> {
  if (timeoutMs <= 0) return promise.then(() => undefined, () => undefined);

  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });

  return Promise.race([promise.then(() => undefined, () => undefined), timeout]).finally(() => {
    if (timer !== null) clearTimeout(timer);
  });
}
