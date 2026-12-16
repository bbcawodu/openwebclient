import type { BifFrame } from '@openwebclient/media-core/bifParser';

/** Controller creating and revoking JPEG ObjectURLs for `.bif` scrubber thumbnails. */
export interface BifThumbPreviewController {
  getFrameUrl(frame: BifFrame | null | undefined): string | null;
  revoke(): void;
}

/**
 * Leak-free JPEG Blob/ObjectURL manager for visual `.bif` trickplay scrubber thumbnails.
 * Revokes prior ObjectURLs immediately on frame change or player teardown to prevent Smart TV OOM.
 */
export function createBifThumbPreview(): BifThumbPreviewController {
  let lastIndex = -1;
  let lastObjectUrl: string | null = null;

  function revoke(): void {
    if (lastObjectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(lastObjectUrl);
    }
    lastObjectUrl = null;
    lastIndex = -1;
  }

  function getFrameUrl(frame: BifFrame | null | undefined): string | null {
    if (!frame || !frame.data || frame.data.byteLength === 0) {
      revoke();
      return null;
    }
    if (frame.index === lastIndex && lastObjectUrl) {
      return lastObjectUrl;
    }

    revoke();
    if (
      typeof Blob !== 'undefined' &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
    ) {
      const bytes = new Uint8Array(frame.data.byteLength);
      bytes.set(frame.data);
      lastObjectUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
      lastIndex = frame.index;
      return lastObjectUrl;
    }

    return null;
  }

  return Object.freeze({ getFrameUrl, revoke });
}
