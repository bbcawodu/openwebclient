import { formatSubtitleStyleCss, getActiveCues } from '@openwebclient/media-core/subtitleParser';
import type { QosMetrics, SubtitleCue } from '@openwebclient/media-core/types';
import {
  DEFAULT_SUBTITLE_DIAGNOSTICS,
  type PlayerDriverLike,
  type PlayerViewState,
  type SubtitleDiagnostics,
} from './constants.ts';
import { formatTimecode, type PlayerElements } from './template.ts';

export type { PlayerDriverLike } from './constants.ts';

export function extractTextTrackLabels(
  adapterTracks?: ReadonlyArray<{ language?: string; label?: string | null; originalTextId?: string | null }> | null,
  video?: { textTracks?: ArrayLike<{ kind?: string; language?: string; label?: string }> } | null,
): string[] {
  const out = new Set<string>();
  for (const t of adapterTracks ?? []) {
    const v = (t.language && t.language !== 'und' ? t.language : t.originalTextId || t.label || 'cc').trim();
    if (v) out.add(v);
  }
  for (const t of Array.from(video?.textTracks ?? [])) {
    if (t.kind && t.kind !== 'subtitles' && t.kind !== 'captions') continue;
    const v = (t.language || t.label || '').trim();
    if (v) out.add(v);
  }
  return Array.from(out);
}

export function syncSelectOptions(
  selectEl: HTMLSelectElement | null | undefined,
  list: ReadonlyArray<string>,
  selected: string,
  prefix: string,
): void {
  if (!selectEl) return;

  const signature = list.join('|');
  if (selectEl.getAttribute('data-sig') !== signature) {
    selectEl.setAttribute('data-sig', signature);
    selectEl.innerHTML = '';
    if (typeof document !== 'undefined') {
      for (const value of list) {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = `${prefix}: ${value}`;
        selectEl.appendChild(opt);
      }
    }
  }

  selectEl.value = selected;
}

export function syncTimeline(els: PlayerElements, state: PlayerViewState): void {
  const pos = state.positionSec || 0;
  const dur = state.durationSec || 0;
  const maxVal = dur > 0 ? dur : 100;
  const clamped = Math.min(maxVal, Math.max(0, pos));
  const pct = maxVal > 0 ? Math.min(100, Math.max(0, (clamped / maxVal) * 100)) : 0;

  els.timeCurrent.textContent = formatTimecode(pos);
  els.timeDuration.textContent = dur > 0 ? formatTimecode(dur) : '--:--';
  els.scrubber.max = String(maxVal);
  els.scrubber.value = String(clamped);
  els.scrubber.style?.setProperty?.('--progress-pct', `${pct.toFixed(2)}%`);
}

export function syncCaption(
  els: PlayerElements,
  state: PlayerViewState,
  manualCaption: string,
  cues: ReadonlyArray<SubtitleCue>,
  liveCtx?: {
    liveStartPosSec?: number | null;
    streamTextTracks?: ReadonlyArray<string>;
    subtitleLoadError?: { kind: 'fetch-error' | 'parse-error' | 'render-error'; message: string } | null;
    hasAssBridge?: boolean;
  },
): SubtitleDiagnostics {
  const el = els.caption;
  const statusEl = els.subtitleStatus;
  const track = state.subtitleTrack || 'off';
  const enabled = Boolean(track && track !== 'off');
  els.selSub?.setAttribute?.('data-cc-active', enabled ? 'true' : 'false');

  let text = manualCaption;
  let diag: SubtitleDiagnostics = DEFAULT_SUBTITLE_DIAGNOSTICS;

  if (enabled) {
    const pos = state.positionSec || 0;
    if (!text && cues.length > 0) {
      let active = getActiveCues(cues, pos);
      const startOffset = liveCtx?.liveStartPosSec ?? null;
      if (active.length === 0 && state.isLive && startOffset !== null && startOffset > 0) {
        active = getActiveCues(cues, Math.max(0, pos - startOffset));
      }
      text = active.map((c) => c.text).join('\n');
    }

    const nativeTracks = els.video?.textTracks;
    let hasShowingNative = false;
    if (nativeTracks && nativeTracks.length > 0) {
      for (const nt of Array.from(nativeTracks)) {
        if (nt.mode === 'showing') hasShowingNative = true;
        if (!text && (nt.mode === 'hidden' || nt.mode === 'showing') && nt.activeCues && nt.activeCues.length > 0) {
          text = Array.from(nt.activeCues)
            .map((c) => ('text' in c && typeof c.text === 'string' ? c.text : ''))
            .filter(Boolean)
            .join('\n');
        }
      }
    }

    const hasStreamTrack = (liveCtx?.streamTextTracks?.length ?? 0) > 0;
    if (liveCtx?.subtitleLoadError) {
      diag = Object.freeze({
        status: liveCtx.subtitleLoadError.kind,
        track,
        message: `Subtitles (${track}) · ${liveCtx.subtitleLoadError.kind.replace('-', ' ')}: ${liveCtx.subtitleLoadError.message}`,
        cueCount: cues.length,
        sourceKind: 'none',
      });
    } else if (liveCtx?.hasAssBridge) {
      diag = Object.freeze({ status: 'active-ass', track, message: '', cueCount: cues.length, sourceKind: 'sidecar-ass' });
    } else if (cues.length > 0) {
      diag = Object.freeze({ status: 'active-cues', track, message: '', cueCount: cues.length, sourceKind: 'sidecar-vtt' });
    } else if (hasShowingNative || hasStreamTrack) {
      diag = Object.freeze({ status: 'active-native', track, message: '', cueCount: 0, sourceKind: 'embedded-stream' });
    } else {
      const msg = state.isLive
        ? `CC (${track}) · Broadcast provides no embedded caption track`
        : `CC (${track}) · Source provides no subtitle track for this title`;
      diag = Object.freeze({ status: 'source-unavailable', track, message: msg, cueCount: 0, sourceKind: 'none' });
      if (!text && state.isLive) text = msg;
    }
  }

  if (statusEl) {
    const showStatus = Boolean(diag.message);
    statusEl.style.display = showStatus ? 'block' : 'none';
    statusEl.textContent = diag.message;
    statusEl.setAttribute?.('data-severity', diag.status === 'source-unavailable' ? 'warn' : diag.message ? 'error' : 'ok');
  }

  if (!text) {
    el.style.display = 'none';
    el.textContent = '';
    return diag;
  }

  const css = formatSubtitleStyleCss(state.subtitleStyle);
  el.style.display = 'block';
  el.style.fontSize = css.fontSize;
  el.style.backgroundColor = css.backgroundColor;

  el.style.textShadow = css.textShadow;
  el.style.color = css.color;
  el.textContent = text;
  return diag;
}

export function syncStatusAndButtons(els: PlayerElements, state: PlayerViewState): void {
  els.title.textContent = state.item?.title || 'Media Player';
  const liveEdge = state.liveEdgeSec ?? (state.durationSec > 0 ? state.durationSec : null);
  const behindLiveSec = state.isLive && liveEdge !== null ? Math.max(0, liveEdge - (state.positionSec || 0)) : 0;

  els.pill.textContent = state.isLive
    ? behindLiveSec > 5 ? `LIVE (-${formatTimecode(behindLiveSec)})` : 'LIVE'
    : `${String(state.status || 'idle').toUpperCase()} · ${state.playMethod || 'DirectStream'}`;
  els.pill.className = state.isLive ? 'pill live' : 'pill';

  const playing = state.status === 'playing';
  els.btnPlay.textContent = playing ? 'Pause' : 'Play';
  els.btnPlay.setAttribute?.('data-playing', playing ? 'true' : 'false');
  els.btnPlay.setAttribute?.('aria-label', playing ? 'Pause (Space / K)' : 'Play (Space / K)');
  if (!playing) els.stage?.setAttribute?.('data-hud-hidden', 'false');

  if (els.btnJumpLive) {
    els.btnJumpLive.style.display = state.isLive && behindLiveSec > 5 ? 'inline-block' : 'none';
    els.btnJumpLive.textContent = `Jump to Live (-${formatTimecode(behindLiveSec)})`;
  }
  els.selRate.value = String(state.playbackRate || 1);
  els.btnSkip.style.display = state.activeSkipSegment ? 'inline-block' : 'none';
  if (state.activeSkipSegment) {
    els.btnSkip.textContent = `Skip ${state.activeSkipSegment.label || 'Segment'}`;
  }

  if (els.ratingOverlay) {
    const ratingCode = state.contentRating?.rating || state.item?.rating || '';
    const visibleSec = state.contentRating?.visibleSec ?? 8;
    const showRating = Boolean(ratingCode && ratingCode !== 'NR' && state.status === 'playing' && (state.positionSec || 0) <= visibleSec);
    els.ratingOverlay.style.display = showRating ? 'block' : 'none';
    if (showRating) {
      const desc = state.contentRating?.descriptors?.length ? ` · ${state.contentRating.descriptors.join(', ')}` : '';
      els.ratingOverlay.textContent = `Rated ${ratingCode}${desc}`;
    }
  }
}

export function syncTrackSelectors(els: PlayerElements, state: PlayerViewState): void {
  const audioList = state.audioTracks || ['en-US'];
  const subList = state.subtitleTracks || ['off', 'en-US'];
  syncSelectOptions(els.selAudio, audioList, state.audioTrack || audioList[0] || 'en-US', 'Audio');
  syncSelectOptions(els.selSub, subList, state.subtitleTrack || 'off', 'CC');
}

export function syncBanners(els: PlayerElements, state: PlayerViewState, errorMessage: string): void {
  els.adBanner.style.display = state.activeAdBreak ? 'flex' : 'none';
  if (state.activeAdBreak) els.adBanner.textContent = `Ad Break (${state.activeAdBreak.remainingSec || 15}s) — Seek locked`;

  const showUpNext = Boolean(state.upNextItem && state.upNextCountdownSec > 0);
  els.upNextBanner.style.display = showUpNext ? 'flex' : 'none';
  if (showUpNext && state.upNextItem) els.upNextText.textContent = `Up Next: ${state.upNextItem.title ?? ''} in ${state.upNextCountdownSec}s`;

  els.errBanner.style.display = errorMessage ? 'flex' : 'none';
  if (errorMessage) els.errBanner.textContent = `Playback Error: ${errorMessage}`;
}

export function syncQos(els: PlayerElements, state: PlayerViewState, qos: QosMetrics | null, driver: PlayerDriverLike | null, showQos: boolean): void {
  const q = qos || driver?.getQos?.();
  if (!showQos || !q) { els.qosBar.textContent = ''; return; }
  const stats = driver?.getActiveAdapter?.()?.getStats?.() as { estimatedBandwidth?: number } | null | undefined;
  const bw = stats?.estimatedBandwidth ? ` · estBw=${Math.round(stats.estimatedBandwidth / 1000)}kbps` : '';
  els.qosBar.textContent = `QoS: engine=${q.activeEngine} · playMethod=${state.playMethod || 'DirectStream'} · rebuffers=${q.rebufferCount} · gapJumps=${q.gapJumpCount}${bw}`;
}
