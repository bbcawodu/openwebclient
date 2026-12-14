export const DRM_KEY_SYSTEMS = Object.freeze({
  WIDEVINE: 'com.widevine.alpha',
  PLAYREADY: 'com.microsoft.playready',
  FAIRPLAY: 'com.apple.fps.1_0',
});

export async function exchangeDrmLicense({
  session,
  messagePayload,
  licenseUrl,
  licenseHeaders,
  fetchImpl,
  activeKeySystem,
  eventBus,
}) {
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

export function emitDrmKeyStatuses({ session, activeKeySystem, eventBus }) {
  const statuses = [];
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
