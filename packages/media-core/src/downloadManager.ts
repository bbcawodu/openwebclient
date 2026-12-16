import type { EventBus } from '@openwebclient/core/types';

/** Backend-issued offline download URL and license expiration window in hours. */
export interface DownloadEntitlement {
  downloadUrl?: string;
  url?: string;
  expiresInHours?: number;
}

/** Structural backend contract providing offline download entitlement requests. */
export interface DownloadBackendLike {
  id?: string;
  capabilities?: { offlineDownloads?: boolean };
  downloads: {
    requestOfflineEntitlement(itemId: string): Promise<DownloadEntitlement>;
  };
}

/** Persisted offline download item record with completion status and expiry window. */
export interface DownloadEntry {
  id: string;
  title: string;
  status: string;
  progressPct: number;
  downloadUrl: string | null;
  expiresInHours: number;
  savedAt: number;
}

export function createDownloadManager({
  backend,
  eventBus = null,
}: {
  backend?: DownloadBackendLike;
  eventBus?: EventBus | null;
} = {}) {
  const downloads = new Map<string, DownloadEntry>();

  function list(): DownloadEntry[] {
    return Array.from(downloads.values());
  }

  function emit(type: string, detail: Record<string, unknown> = {}): void {
    if (eventBus) eventBus.emit(type, { downloads: list(), ...detail });
  }

  async function queueDownload(item: { id: string; title: string }): Promise<DownloadEntry> {
    if (!backend?.capabilities?.offlineDownloads) {
      throw new Error(`Backend "${backend?.id ?? 'unknown'}" does not support offline downloads.`);
    }

    const entitlement = await backend.downloads.requestOfflineEntitlement(item.id);
    const entry: DownloadEntry = {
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

  function removeDownload(itemId: string): boolean {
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
