import type { StructuredLogger } from '@openwebclient/core/logger';
import { normalizeMediaItem, type RawMediaItemInput } from './contract.ts';
import type { MediaItem } from './types.ts';

/** Summary of healthy, healed, and quarantined entries after catalog sanitization. */
export interface QuarantineCatalogResult {
  readonly items: MediaItem[];
  readonly healedCount: number;
  readonly quarantinedCount: number;
  readonly allCorrupt: boolean;
}

/**
 * Self-healing catalog item normalization boundary (RFC-001 §8.4).
 * Repairs missing optional metadata with safe typed defaults; returns `null`
 * when an entry lacks a valid non-empty `id` so callers can quarantine it.
 */
export function normalizeCatalogItem(
  raw: unknown,
  logger?: Pick<StructuredLogger, 'warn'> | null,
): { item: MediaItem | null; healed: boolean } {
  if (!raw || typeof raw !== 'object') {
    logger?.warn('Quarantined non-object catalog item', { rawType: typeof raw });
    return { item: null, healed: false };
  }
  const rec = raw as Record<string, unknown>;
  const id = typeof rec['id'] === 'string' ? rec['id'].trim() : '';
  if (!id) {
    logger?.warn('Quarantined catalog item missing required id', { keys: Object.keys(rec) });
    return { item: null, healed: false };
  }

  let healed = false;
  let title = typeof rec['title'] === 'string' ? rec['title'].trim() : '';
  if (!title) {
    title = `Untitled (${id})`;
    healed = true;
    logger?.warn('Healed missing catalog item title', { id });
  }

  const normalized = normalizeMediaItem({
    ...(rec as RawMediaItemInput),
    id,
    title,
    kind: typeof rec['kind'] === 'string' && rec['kind'] ? rec['kind'] : 'SERIES',
    rating: typeof rec['rating'] === 'string' && rec['rating'] ? rec['rating'] : 'NR',
    durationLabel:
      typeof rec['durationLabel'] === 'string' && rec['durationLabel']
        ? rec['durationLabel']
        : '45m',
  });

  return { item: normalized, healed };
}

/**
 * Filters corrupt entries from upstream catalog lists without crashing healthy
 * siblings, emitting a loud diagnostic error only if zero healthy items remain.
 */
export function quarantineCorruptCatalogItems(
  rawItems: ReadonlyArray<unknown>,
  logger?: Pick<StructuredLogger, 'warn' | 'error'> | null,
): QuarantineCatalogResult {
  const items: MediaItem[] = [];
  let healedCount = 0;
  let quarantinedCount = 0;

  for (const raw of rawItems) {
    const { item, healed } = normalizeCatalogItem(raw, logger);
    if (!item) {
      quarantinedCount += 1;
      continue;
    }
    if (healed) healedCount += 1;
    items.push(item);
  }

  const allCorrupt = rawItems.length > 0 && items.length === 0;
  if (allCorrupt) {
    logger?.error('ALL CATALOG ITEMS CORRUPTED ERROR: zero healthy entries survived quarantine', {
      totalReceived: rawItems.length,
      quarantinedCount,
    });
  }

  return Object.freeze({ items, healedCount, quarantinedCount, allCorrupt });
}
