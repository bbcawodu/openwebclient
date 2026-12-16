/** Jellyfin 10.9+ trickplay sprite sheet grid dimensions and frame interval in milliseconds. */
export interface JellyfinTrickplayInfo {
  width: number;
  height: number;
  tileWidth: number;
  tileHeight: number;
  thumbnailCount: number;
  intervalMs: number;
}

/** Resolved trickplay sprite sheet URL and negative CSS background pixel offsets. */
export interface TrickplaySpriteFrame {
  readonly frameIndex: number;
  readonly tileIndex: number;
  readonly tileUrl: string;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Resolves a playback timestamp into exact Jellyfin 10.9+ tiled Trickplay
 * JPEG sprite coordinates (`/Videos/{itemId}/Trickplay/{width}/{tileIndex}.jpg`).
 */
export function resolveTrickplaySpritePosition(options: {
  serverUrl: string;
  itemId: string;
  positionSec: number;
  info: JellyfinTrickplayInfo;
  apiKey?: string | null;
}): TrickplaySpriteFrame | null {
  const { serverUrl, itemId, positionSec, info, apiKey } = options;
  if (!info || info.intervalMs <= 0 || info.tileWidth <= 0 || info.tileHeight <= 0 || info.thumbnailCount <= 0) {
    return null;
  }

  const safeSec = Math.max(0, Number.isFinite(positionSec) ? positionSec : 0);
  const rawIndex = Math.floor((safeSec * 1000) / info.intervalMs);
  const frameIndex = Math.max(0, Math.min(info.thumbnailCount - 1, rawIndex));
  const perTile = info.tileWidth * info.tileHeight;

  const tileIndex = Math.floor(frameIndex / perTile);
  const indexInTile = frameIndex % perTile;
  const col = indexInTile % info.tileWidth;
  const row = Math.floor(indexInTile / info.tileWidth);

  const origin = serverUrl.replace(/\/+$/, '');
  const query = apiKey ? `?api_key=${encodeURIComponent(apiKey)}` : '';
  const tileUrl = `${origin}/Videos/${encodeURIComponent(itemId)}/Trickplay/${info.width}/${tileIndex}.jpg${query}`;

  return Object.freeze({
    frameIndex,
    tileIndex,
    tileUrl,
    offsetX: -(col * info.width),
    offsetY: -(row * info.height),
    width: info.width,
    height: info.height,
  });
}
