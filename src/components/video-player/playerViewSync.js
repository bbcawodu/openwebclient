import {
  formatSubtitleStyleCss,
  getActiveCues,
} from '../../media/subtitleParser.js';
import { formatTimecode } from './template.js';

export function syncSelectOptions(selectEl, list, selected, prefix) {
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

export function syncTimeline(els, state) {
  const pos = state.positionSec || 0;
  const dur = state.durationSec || 0;
  els.timeCurrent.textContent = formatTimecode(pos);
  els.timeDuration.textContent = dur > 0 ? formatTimecode(dur) : '--:--';
  els.scrubber.max = String(dur > 0 ? dur : 100);
  els.scrubber.value = String(Math.min(dur > 0 ? dur : 100, pos));
}

export function syncCaption(els, state, manualCaption, cues) {
  const el = els.caption;
  let text = manualCaption;
  if (!text && state.subtitleTrack && state.subtitleTrack !== 'off' && cues.length > 0) {
    text = getActiveCues(cues, state.positionSec || 0)
      .map((c) => c.text)
      .join('\n');
  }
  if (!text) {
    el.style.display = 'none';
    el.textContent = '';
    return;
  }
  const css = formatSubtitleStyleCss(state.subtitleStyle);
  el.style.display = 'block';
  el.style.fontSize = css.fontSize;
  el.style.backgroundColor = css.backgroundColor;
  el.style.textShadow = css.textShadow;
  el.style.color = css.color;
  el.textContent = text;
}

export function syncStatusAndButtons(els, state) {
  els.title.textContent = state.item?.title || 'Media Player';
  els.pill.textContent = state.isLive
    ? 'LIVE'
    : `${String(state.status || 'idle').toUpperCase()} · ${state.playMethod || 'DirectStream'}`;
  els.pill.className = state.isLive ? 'pill live' : 'pill';
  els.btnPlay.textContent = state.status === 'playing' ? 'Pause' : 'Play';
  els.selRate.value = String(state.playbackRate || 1);
  els.btnSkip.style.display = state.activeSkipSegment ? 'inline-block' : 'none';
  if (state.activeSkipSegment) {
    els.btnSkip.textContent = `Skip ${state.activeSkipSegment.label || 'Segment'}`;
  }
}

export function syncTrackSelectors(els, state) {
  const audioList = state.audioTracks || ['en-US'];
  const subList = state.subtitleTracks || ['off', 'en-US'];
  syncSelectOptions(els.selAudio, audioList, state.audioTrack || audioList[0], 'Audio');
  syncSelectOptions(els.selSub, subList, state.subtitleTrack || 'off', 'CC');
}

export function syncBanners(els, state, errorMessage) {
  els.adBanner.style.display = state.activeAdBreak ? 'flex' : 'none';
  if (state.activeAdBreak) {
    els.adBanner.textContent = `Ad Break (${state.activeAdBreak.remainingSec || 15}s) — Seek locked`;
  }

  const showUpNext = Boolean(state.upNextItem && state.upNextCountdownSec > 0);
  els.upNextBanner.style.display = showUpNext ? 'flex' : 'none';
  if (showUpNext) {
    els.upNextText.textContent = `Up Next: ${state.upNextItem.title} in ${state.upNextCountdownSec}s`;
  }

  els.errBanner.style.display = errorMessage ? 'flex' : 'none';
  if (errorMessage) {
    els.errBanner.textContent = `Playback Error: ${errorMessage}`;
  }
}

export function syncQos(els, state, qos, driver, showQos) {
  const q = qos || driver?.getQos?.();
  if (!showQos || !q) {
    els.qosBar.textContent = '';
    return;
  }
  const stats = driver?.getActiveAdapter?.()?.getStats?.();
  const bw = stats?.estimatedBandwidth
    ? ` · estBw=${Math.round(stats.estimatedBandwidth / 1000)}kbps`
    : '';
  els.qosBar.textContent = `QoS: engine=${q.activeEngine} · playMethod=${state.playMethod || 'DirectStream'} · rebuffers=${q.rebufferCount} · gapJumps=${q.gapJumpCount}${bw}`;
}
