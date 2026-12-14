/**
 * Real W3C Encrypted Media Extensions (EME) & DRM License Session Controller.
 * Probes Widevine / PlayReady / FairPlay from `DeviceContext.playbackProfile.drmSystems`,
 * negotiates `MediaKeys`, acquires licenses via injectable `fetchImpl`, and surfaces
 * distinguishable HDCP (`output-restricted`) and `expired` key-status failures.
 */

export const DRM_KEY_SYSTEMS = Object.freeze({
  WIDEVINE: 'com.widevine.alpha',
  PLAYREADY: 'com.microsoft.playready',
  FAIRPLAY: 'com.apple.fps.1_0',
});

export function createDrmController({
  deviceContext = null,
  navigatorImpl = typeof navigator !== 'undefined' ? navigator : null,
  fetchImpl = typeof fetch !== 'undefined' ? fetch : null,
  eventBus = null,
} = {}) {
  let activeKeySystem = null;
  let activeMediaKeys = null;
  const activeSessions = new Set();

  async function probeSupportedKeySystem({
    preferredSystems = deviceContext?.playbackProfile?.drmSystems || [DRM_KEY_SYSTEMS.WIDEVINE],
    videoContentType = 'video/mp4; codecs="avc1.640028"',
    audioContentType = 'audio/mp4; codecs="mp4a.40.2"',
    robustness = deviceContext?.playbackProfile?.lowMemoryMode ? 'SW_SECURE_CRYPTO' : 'SW_SECURE_DECODE',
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
        // Try next candidate DRM system.
      }
    }
    return { supported: false, keySystem: null, access: null, reason: 'No matching DRM key system supported' };
  }

  async function attachToVideo(videoElement, { licenseUrl, licenseHeaders = {}, initDataType = 'cenc', initData = null } = {}) {
    if (!videoElement || typeof videoElement.setMediaKeys !== 'function') {
      throw new Error('DRM attach requires a media element supporting setMediaKeys().');
    }
    const probe = await probeSupportedKeySystem();
    if (!probe.supported || !probe.access) {
      const err = new Error(probe.reason || 'DRM key system unsupported on this client');
      err.code = 'DRM_UNSUPPORTED';
      throw err;
    }

    activeMediaKeys = await probe.access.createMediaKeys();
    await videoElement.setMediaKeys(activeMediaKeys);

    async function handleLicenseExchange(session, messagePayload) {
      if (!licenseUrl || typeof fetchImpl !== 'function') {
        throw new Error('DRM license acquisition requires licenseUrl and fetchImpl.');
      }
      const res = await fetchImpl(licenseUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/octet-stream', ...licenseHeaders },
        body: messagePayload,
      });
      if (!res.ok) {
        const err = new Error(`DRM license request failed (${res.status})`);
        err.code = `DRM_LICENSE_HTTP_${res.status}`;
        throw err;
      }
      const licenseBuf = await res.arrayBuffer();
      await session.update(licenseBuf);
      if (eventBus) eventBus.emit('drm:license-updated', { keySystem: activeKeySystem });
    }

    async function openSession(type, data) {
      const session = activeMediaKeys.createSession();
      activeSessions.add(session);

      session.addEventListener?.('message', async (ev) => {
        try {
          await handleLicenseExchange(session, ev.message);
        } catch (err) {
          if (eventBus) eventBus.emit('drm:error', { code: err.code || 'DRM_LICENSE_ERR', message: err.message });
        }
      });

      session.addEventListener?.('keystatuseschange', () => {
        const statuses = [];
        if (session.keyStatuses && typeof session.keyStatuses.forEach === 'function') {
          session.keyStatuses.forEach((status) => statuses.push(status));
        }
        if (statuses.includes('output-restricted')) {
          if (eventBus) {
            eventBus.emit('drm:error', {
              code: 'DRM_OUTPUT_RESTRICTED',
              message: 'HDCP output restriction blocked protected playback.',
            });
          }
        } else if (statuses.includes('expired')) {
          if (eventBus) {
            eventBus.emit('drm:error', {
              code: 'DRM_LICENSE_EXPIRED',
              message: 'DRM license expired; re-acquisition required.',
            });
          }
        } else if (eventBus) {
          eventBus.emit('drm:key-status', { keySystem: activeKeySystem, statuses });
        }
      });

      await session.generateRequest(type, data);
      return session;
    }

    const onEncrypted = (ev) => {
      openSession(ev.initDataType || initDataType, ev.initData).catch((err) => {
        if (eventBus) eventBus.emit('drm:error', { code: err.code || 'DRM_SESSION_ERR', message: err.message });
      });
    };
    videoElement.addEventListener?.('encrypted', onEncrypted);

    if (initData) {
      await openSession(initDataType, initData);
    }

    return {
      keySystem: activeKeySystem,
      openSession,
      async dispose() {
        videoElement.removeEventListener?.('encrypted', onEncrypted);
        for (const s of activeSessions) {
          if (typeof s.close === 'function') await s.close().catch(() => {});
        }
        activeSessions.clear();
      },
    };
  }

  return Object.freeze({
    getActiveKeySystem: () => activeKeySystem,
    probeSupportedKeySystem,
    attachToVideo,
  });
}
