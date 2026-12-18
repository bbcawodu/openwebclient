import type { VideoPlayerHostLike } from './constants.ts';
import type { PlayerElements } from './template.ts';

type FullscreenCapable = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  webkitEnterFullscreen?: () => void;
};

type DocFullscreen = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

const HUD_IDLE_HIDE_MS = 3000;
const TOAST_MS = 1100;

/** Syncs `data-fullscreen` and accessible labels on stage and fullscreen button. */
export function syncFullscreenAttributes(els: PlayerElements, isFs: boolean): void {
  els.stage.setAttribute?.('data-fullscreen', isFs ? 'true' : 'false');
  els.btnFs.setAttribute?.('data-fullscreen', isFs ? 'true' : 'false');
  els.btnFs.setAttribute?.('aria-label', isFs ? 'Exit Fullscreen (F)' : 'Enter Fullscreen (F)');
}

/** Toggles fullscreen on the player stage with Safari/WebKit fallbacks. */
export function togglePlayerFullscreen(els: PlayerElements): boolean {
  const doc = typeof document !== 'undefined' ? (document as DocFullscreen) : null;
  const activeFs = doc ? (doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null) : null;

  if (activeFs) {
    if (typeof doc?.exitFullscreen === 'function') void doc.exitFullscreen().catch(() => {});
    else if (typeof doc?.webkitExitFullscreen === 'function') void doc.webkitExitFullscreen();
    syncFullscreenAttributes(els, false);
    return false;
  }

  const stage = els.stage as FullscreenCapable;
  const video = els.video as FullscreenCapable;

  if (typeof stage.requestFullscreen === 'function') void stage.requestFullscreen().catch(() => {});
  else if (typeof stage.webkitRequestFullscreen === 'function') void stage.webkitRequestFullscreen();
  else if (typeof video.webkitEnterFullscreen === 'function') video.webkitEnterFullscreen();

  syncFullscreenAttributes(els, true);
  return true;
}

/** Creates an auto-hiding HUD timer and transient center feedback toast controller. */
export function createPlayerHudController(host: VideoPlayerHostLike, els: PlayerElements) {
  let hudTimer: ReturnType<typeof setTimeout> | null = null;
  let toastTimer: ReturnType<typeof setTimeout> | null = null;

  const showToast = (label: string): void => {
    if (!els.actionToast) return;
    els.actionToast.textContent = label;
    els.actionToast.style.display = 'block';

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (els.actionToast) els.actionToast.style.display = 'none';
    }, TOAST_MS);
  };

  const wakeHud = (): void => {
    els.stage.setAttribute?.('data-hud-hidden', 'false');
    if (hudTimer) clearTimeout(hudTimer);
    if (host._state.status !== 'playing' || els.stage.getAttribute?.('data-url-open') === 'true') return;

    hudTimer = setTimeout(() => {
      if (host._state.status === 'playing' && els.stage.getAttribute?.('data-url-open') !== 'true') {
        els.stage.setAttribute?.('data-hud-hidden', 'true');
      }
    }, HUD_IDLE_HIDE_MS);
  };

  const onFsChange = (): void => {
    const doc = typeof document !== 'undefined' ? (document as DocFullscreen) : null;
    syncFullscreenAttributes(els, Boolean(doc?.fullscreenElement ?? doc?.webkitFullscreenElement));
  };

  const destroy = (): void => {
    if (hudTimer) clearTimeout(hudTimer);
    if (toastTimer) clearTimeout(toastTimer);
  };

  return Object.freeze({ showToast, wakeHud, onFsChange, destroy });
}
