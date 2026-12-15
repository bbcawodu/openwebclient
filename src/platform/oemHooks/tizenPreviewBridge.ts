/** App-level tile input serialized into a Samsung Smart Hub 16:9 preview card. */
export interface TizenPreviewTile {
  id: string;
  title: string;
  imageUrl: string;
  deepLinkPath: string;
  subtitle?: string;
  isPlayable?: boolean;
}

/** Named shelf of preview tiles (capped at 12 per section) for Samsung Smart Hub. */
export interface TizenPreviewSection {
  title: string;
  tiles: ReadonlyArray<TizenPreviewTile>;
}

/** Wire JSON schema accepted by Samsung `webapis.preview.setPreviewData`. */
export interface TizenPreviewPayload {
  sections: Array<{
    title: string;
    tiles: Array<{
      title: string;
      image_ratio: '16by9';
      image_url: string;
      action_data: string;
      is_playable: boolean;
      subtitle?: string;
    }>;
  }>;
}

/** Structural subset of Samsung Tizen `webapis.preview` launcher row API. */
export interface TizenPreviewApiLike {
  setPreviewData(
    jsonPayload: string,
    onSuccess?: () => void,
    onError?: (err: unknown) => void,
  ): void;
}

/** Safe publisher for Samsung Smart Hub preview shelves with graceful non-Tizen fallback. */
export interface TizenPreviewBridge {
  readonly available: boolean;
  buildPayload(sections: ReadonlyArray<TizenPreviewSection>): TizenPreviewPayload;
  publish(sections: ReadonlyArray<TizenPreviewSection>): Promise<{ ok: boolean; tileCount: number; reason?: string }>;
}

/**
 * Dependency-injected bridge for Samsung Smart Hub Preview rows (`webapis.preview`).
 * Serializes Continue Watching / Recently Added tiles with deep-link action data
 * and degrades gracefully to a no-op outside Tizen.
 */
export function createTizenPreviewBridge(
  options: { previewApi?: TizenPreviewApiLike | null } = {},
): TizenPreviewBridge {
  const api = options.previewApi ?? null;

  function buildPayload(sections: ReadonlyArray<TizenPreviewSection>): TizenPreviewPayload {
    return {
      sections: sections.map((sec) => ({
        title: sec.title,
        tiles: sec.tiles.slice(0, 12).map((tile) => ({
          title: tile.title,
          image_ratio: '16by9',
          image_url: tile.imageUrl,
          action_data: JSON.stringify({ path: tile.deepLinkPath, itemId: tile.id }),
          is_playable: tile.isPlayable !== false,
          ...(tile.subtitle ? { subtitle: tile.subtitle } : {}),
        })),
      })),
    };
  }

  async function publish(
    sections: ReadonlyArray<TizenPreviewSection>,
  ): Promise<{ ok: boolean; tileCount: number; reason?: string }> {
    const payload = buildPayload(sections);
    const tileCount = payload.sections.reduce((acc, s) => acc + s.tiles.length, 0);
    if (!api || typeof api.setPreviewData !== 'function') {
      return { ok: false, tileCount, reason: 'TIZEN_PREVIEW_API_UNAVAILABLE' };
    }

    return new Promise((resolve) => {
      try {
        api.setPreviewData(
          JSON.stringify(payload),
          () => resolve({ ok: true, tileCount }),
          (err) => resolve({ ok: false, tileCount, reason: err instanceof Error ? err.message : String(err) }),
        );
      } catch (error: unknown) {
        resolve({ ok: false, tileCount, reason: error instanceof Error ? error.message : String(error) });
      }
    });
  }

  return Object.freeze({
    available: Boolean(api && typeof api.setPreviewData === 'function'),
    buildPayload,
    publish,
  });
}
