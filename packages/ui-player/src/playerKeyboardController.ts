import { emitComponentEvent, isEditableEventTarget, resolveEventOrigin } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from './constants.ts';
import { createPlayerHudController } from './playerHudController.ts';
import type { PlayerElements } from './template.ts';

function isVisibleControl(el: HTMLElement): boolean {
  if ((el as HTMLButtonElement).disabled || el.style?.display === 'none') return false;
  if (typeof getComputedStyle === 'function' && typeof Element !== 'undefined' && el instanceof Element) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
  }
  return true;
}

/** Binds unified Desktop keyboard shortcuts, Smart TV LRUD focus navigation, and HUD auto-hide. */
export function bindPlayerKeyboardAndHud(host: VideoPlayerHostLike, els: PlayerElements): () => void {
  const hud = createPlayerHudController(host, els);
  const docTarget = typeof document !== 'undefined' ? document : null;

  const getControlRow = (): HTMLElement[] => {
    const seekBack = els.stage.querySelector('button[data-cmd="seek-back"]') as HTMLElement | null;
    const seekFwd = els.stage.querySelector('button[data-cmd="seek-forward"]') as HTMLElement | null;
    const btnDl = els.stage.querySelector('button[data-cmd="download"]') as HTMLElement | null;

    const ordered: Array<HTMLElement | null | undefined> = [
      els.btnPlay,
      seekBack,
      seekFwd,
      els.btnJumpLive,
      els.btnMute,
      els.volSlider,
      els.selRate,
      els.selAudio,
      els.selSub,
      btnDl,
      els.btnPip,
      els.btnFs,
    ];

    return ordered.filter((n): n is HTMLElement => Boolean(n) && isVisibleControl(n as HTMLElement));
  };

  const seekBy = (deltaSec: number): void => {
    if (host._state.status === 'ad-break') return;
    const base = els.video.currentTime || host._state.positionSec || 0;
    const maxDur = Number.isFinite(els.video.duration) && els.video.duration > 0 ? els.video.duration : host._state.durationSec || Infinity;
    const next = Math.max(0, Math.min(maxDur, base + deltaSec));

    els.video.currentTime = next;
    host._state = { ...host._state, positionSec: next };
    host.updateTimeline();
    host.updateCaption();

    hud.showToast(deltaSec > 0 ? `+${Math.round(deltaSec)}s` : `${Math.round(deltaSec)}s`);
    emitComponentEvent(host, 'sbc-player-action', { command: 'seek', positionSec: next });
  };

  const adjustVolume = (delta: number): void => {
    const cur = els.video.muted ? 0 : (Number.isFinite(els.video.volume) ? els.video.volume : 1);
    const next = Math.max(0, Math.min(1, Number((cur + delta).toFixed(2))));

    els.video.volume = next;
    els.video.muted = next === 0;
    els.volSlider.value = String(next);

    els.btnMute.textContent = els.video.muted ? 'Unmute' : 'Mute';
    els.btnMute.setAttribute?.('data-muted', els.video.muted ? 'true' : 'false');
    hud.showToast(els.video.muted ? 'Muted' : `Volume ${Math.round(next * 100)}%`);
  };

  const handleShortcutKey = (key: string, tag: string, target: HTMLElement | null): boolean => {
    const lower = key.toLowerCase();

    if ((key === ' ' && (tag !== 'BUTTON' || target === els.btnPlay)) || lower === 'k' || key === 'MediaPlayPause') {
      els.btnPlay.click();
      hud.showToast(els.video.paused ? 'Paused' : 'Playing');
      return true;
    }

    if (lower === 'm') {
      els.btnMute.click();
      hud.showToast(els.video.muted ? 'Muted' : 'Unmuted');
      return true;
    }

    if (lower === 'f') { els.btnFs.click(); return true; }
    if (lower === 'i') { els.btnToggleQos?.click(); return true; }
    if (lower === 'j' || lower === 'l') { seekBy(lower === 'j' ? -10 : 10); return true; }

    if (lower === 'c') {
      const tracks = host._state.subtitleTracks.filter((t) => t && t !== 'off');
      const next = host._state.subtitleTrack === 'off' ? (tracks[0] ?? 'en-US') : 'off';

      els.selSub.value = next;
      host._driver?.selectTextTrack(next);
      host._state = { ...host._state, subtitleTrack: next };

      host.updateCaption();
      emitComponentEvent(host, 'sbc-player-action', { command: 'set-subtitle', subtitleTrack: next });
      hud.showToast(next === 'off' ? 'Captions Off' : `CC: ${next}`);
      return true;
    }

    if (key === 'Escape' && els.stage.getAttribute?.('data-url-open') === 'true') {
      els.stage.setAttribute?.('data-url-open', 'false');
      return true;
    }

    if (/^[0-9]$/.test(key) && host._state.durationSec > 0) {
      seekBy(host._state.durationSec * (Number(key) / 10) - (els.video.currentTime || host._state.positionSec));
      return true;
    }

    return false;
  };

  const handleArrowKey = (key: string, target: HTMLElement | null): void => {
    const controls = getControlRow();
    const ctrlIdx = target ? controls.indexOf(target) : -1;

    if (target === els.scrubber) {
      if (key === 'ArrowLeft') seekBy(-5);
      else if (key === 'ArrowRight') seekBy(5);
      else if (key === 'ArrowDown') (controls[0] ?? els.btnPlay).focus?.();
      else els.btnToggleUrl?.focus?.();
      return;
    }

    if (ctrlIdx >= 0) {
      if (key === 'ArrowLeft' && ctrlIdx > 0) controls[ctrlIdx - 1]?.focus?.();
      else if (key === 'ArrowRight' && ctrlIdx < controls.length - 1) controls[ctrlIdx + 1]?.focus?.();
      else if (key === 'ArrowUp') els.scrubber.focus?.();
      return;
    }

    if (key === 'ArrowLeft') seekBy(-10);
    else if (key === 'ArrowRight') seekBy(10);
    else if (key === 'ArrowUp') adjustVolume(0.1);
    else adjustVolume(-0.1);
  };

  function handleKeyDown(e: KeyboardEvent): void {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isEditableEventTarget(e)) return;

    const target = resolveEventOrigin(e);
    const tag = target?.tagName?.toUpperCase() ?? '';

    const fromDoc = docTarget !== null && e.currentTarget === docTarget;
    if (fromDoc) {
      if (target && els.stage.contains?.(target)) return;
      if (target && target !== docTarget.body && target !== docTarget.documentElement) return;
    }

    hud.wakeHud();
    if (tag === 'SELECT' && (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
      e.stopPropagation?.();
      return;
    }

    if (handleShortcutKey(e.key, tag, target)) {
      e.preventDefault?.();
      e.stopPropagation?.();
      return;
    }

    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault?.();
      e.stopPropagation?.();
      handleArrowKey(e.key, target);
    }
  }

  els.stage.addEventListener('keydown', handleKeyDown);
  els.stage.addEventListener('mousemove', hud.wakeHud);
  els.stage.addEventListener('pointermove', hud.wakeHud);
  els.stage.addEventListener('focusin', hud.wakeHud);

  docTarget?.addEventListener?.('keydown', handleKeyDown);
  docTarget?.addEventListener?.('fullscreenchange', hud.onFsChange);
  docTarget?.addEventListener?.('webkitfullscreenchange', hud.onFsChange);

  return () => {
    hud.destroy();
    els.stage.removeEventListener('keydown', handleKeyDown);
    els.stage.removeEventListener('mousemove', hud.wakeHud);
    els.stage.removeEventListener('pointermove', hud.wakeHud);
    els.stage.removeEventListener('focusin', hud.wakeHud);

    docTarget?.removeEventListener?.('keydown', handleKeyDown);
    docTarget?.removeEventListener?.('fullscreenchange', hud.onFsChange);
    docTarget?.removeEventListener?.('webkitfullscreenchange', hud.onFsChange);
  };
}
