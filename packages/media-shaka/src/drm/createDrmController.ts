import type { EventBus } from '@openwebclient/core/types';
import type { DeviceContext } from '@openwebclient/platform/types';
import type { VideoElementLike } from '@openwebclient/media-core/types';
import {
  DRM_KEY_SYSTEMS,
  emitDrmKeyStatuses,
  exchangeDrmLicense,
  raceBoundedTeardown,
  type CodedError,
  type DrmFetchLike,
  type DrmKeySessionLike,
  type DrmNavigatorLike,
  type MediaKeysLike,
} from './licenseExchange.ts';

export type { DrmNavigatorLike } from './licenseExchange.ts';

export function createDrmController({
  deviceContext = null,
  navigatorImpl = typeof navigator !== 'undefined' ? (navigator as unknown as DrmNavigatorLike) : null,
  fetchImpl = typeof fetch !== 'undefined' ? (fetch as unknown as DrmFetchLike) : null,
  eventBus = null,
  closeTimeoutMs = 1500,
}: {
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  navigatorImpl?: DrmNavigatorLike | null;
  fetchImpl?: DrmFetchLike | null;
  eventBus?: EventBus | null;
  closeTimeoutMs?: number;
} = {}) {
  let activeKeySystem: string | null = null;
  let activeMediaKeys: MediaKeysLike | null = null;
  const activeSessions = new Set<DrmKeySessionLike>();

  async function probeSupportedKeySystem({
    preferredSystems = deviceContext?.playbackProfile?.drmSystems || [DRM_KEY_SYSTEMS.WIDEVINE],
    videoContentType = 'video/mp4; codecs="avc1.640028"',
    audioContentType = 'audio/mp4; codecs="mp4a.40.2"',
    robustness = deviceContext?.playbackProfile?.lowMemoryMode ? 'SW_SECURE_CRYPTO' : 'SW_SECURE_DECODE',
  }: {
    preferredSystems?: readonly string[];
    videoContentType?: string;
    audioContentType?: string;
    robustness?: string;
  } = {}) {
    if (!navigatorImpl || typeof navigatorImpl.requestMediaKeySystemAccess !== 'function') {
      return { supported: false, keySystem: null, access: null, reason: 'EME API unavailable' };
    }

    const config = [
      {
        initDataTypes: ['cenc'],
        videoCapabilities: [{ contentType: videoContentType, robustness }],
        audioCapabilities: [{ contentType: audioContentType, robustness: 'SW_SECURE_CRYPTO' }],
      },
    ];

    for (const system of preferredSystems) {
      try {
        const access = await navigatorImpl.requestMediaKeySystemAccess(system, config);
        activeKeySystem = system;
        if (eventBus) eventBus.emit('drm:system-selected', { keySystem: system, robustness });
        return { supported: true, keySystem: system, access };
      } catch {
        // Try next candidate DRM key system.
      }
    }

    return { supported: false, keySystem: null, access: null, reason: 'No matching DRM key system supported' };
  }

  async function attachToVideo(
    videoElement: VideoElementLike,
    {
      licenseUrl, licenseHeaders = {}, initDataType = 'cenc', initData = null,
    }: { licenseUrl?: string; licenseHeaders?: Record<string, string>; initDataType?: string; initData?: BufferSource | null } = {},
  ) {
    if (!videoElement || typeof videoElement.setMediaKeys !== 'function') {
      throw new Error('DRM attach requires a media element supporting setMediaKeys().');
    }
    const probe = await probeSupportedKeySystem();
    if (!probe.supported || !probe.access) {
      const err = new Error(probe.reason || 'DRM key system unsupported on this client') as CodedError;
      err.code = 'DRM_UNSUPPORTED';
      throw err;
    }
    activeMediaKeys = await probe.access.createMediaKeys();
    await videoElement.setMediaKeys(activeMediaKeys);

    async function openSession(type: string, data: BufferSource): Promise<DrmKeySessionLike> {
      const session = activeMediaKeys!.createSession();
      activeSessions.add(session);

      session.addEventListener?.('message', async (ev) => {
        try {
          await exchangeDrmLicense({
            session, messagePayload: ev.message, licenseUrl, licenseHeaders, fetchImpl, activeKeySystem, eventBus,
          });
        } catch (err: unknown) {
          const ce = err as CodedError;
          eventBus?.emit('drm:error', { code: ce?.code || 'DRM_LICENSE_ERR', message: ce?.message || String(err) });
        }
      });

      session.addEventListener?.('keystatuseschange', () => {
        emitDrmKeyStatuses({ session, activeKeySystem, eventBus });
      });

      await session.generateRequest(type, data);
      return session;
    }

    const onEncrypted = (rawEv: unknown): void => {
      const ev = rawEv as { initDataType?: string; initData?: BufferSource };
      if (!ev.initData) return;
      openSession(ev.initDataType || initDataType, ev.initData).catch((err: unknown) => {
        const ce = err as CodedError;
        eventBus?.emit('drm:error', { code: ce?.code || 'DRM_SESSION_ERR', message: ce?.message || String(err) });
      });
    };
    videoElement.addEventListener?.('encrypted', onEncrypted);
    if (initData) await openSession(initDataType, initData);

    return {
      keySystem: activeKeySystem,
      openSession,
      async dispose(): Promise<void> {
        videoElement.removeEventListener?.('encrypted', onEncrypted);
        const sessions = Array.from(activeSessions);
        activeSessions.clear();

        await Promise.allSettled(
          sessions.map((s) => (typeof s.close === 'function' ? raceBoundedTeardown(s.close(), closeTimeoutMs) : Promise.resolve())),
        );

        if (typeof videoElement.setMediaKeys === 'function') {
          await raceBoundedTeardown(videoElement.setMediaKeys(null), closeTimeoutMs);
        }
        activeMediaKeys = null;
      },
    };
  }

  return Object.freeze({ getActiveKeySystem: () => activeKeySystem, probeSupportedKeySystem, attachToVideo });
}
