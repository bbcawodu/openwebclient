/**
 * Event-driven Offline Download Queue controller delegating entitlements
 * to an injected `MediaBackendContract` (`backend.downloads`).
 */
export function createDownloadManager({ backend, eventBus = null } = {}) {
  const downloads = new Map();

  function list() {
    return Array.from(downloads.values());
  }

  function emit(type, detail = {}) {
    if (eventBus) eventBus.emit(type, { downloads: list(), ...detail });
  }

  async function queueDownload(item) {
    if (!backend?.capabilities?.offlineDownloads) {
      throw new Error(`Backend "${backend?.id}" does not support offline downloads.`);
    }
    const entitlement = await backend.downloads.requestOfflineEntitlement(item.id);
    const entry = {
      id: item.id,
      title: item.title,
      status: 'completed',
      progressPct: 100,
      downloadUrl: entitlement.downloadUrl || entitlement.url || null,
      expiresInHours: entitlement.expiresInHours ?? 72,
      savedAt: Date.now(),
    };
    downloads.set(item.id, entry);
    emit('downloads:updated', { item: entry });
    return entry;
  }

  function removeDownload(itemId) {
    const existed = downloads.delete(itemId);
    if (existed) emit('downloads:removed', { itemId });
    return existed;
  }

  return Object.freeze({
    isSupported: () => Boolean(backend?.capabilities?.offlineDownloads),
    list,
    queueDownload,
    removeDownload,
  });
}
