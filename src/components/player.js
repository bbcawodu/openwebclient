import { escapeHtml } from './primitives.js';

const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

export class SbcVideoPlayer extends BaseElement {
  set playerState(val) {
    this._state = val || {};
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const s = this._state || {
      status: 'idle',
      item: { title: 'No Media Loaded' },
      positionSec: 0,
      durationSec: 0,
      audioTrack: 'en-US',
      subtitleTrack: 'off',
      isLive: false,
      activeSkipSegment: null,
      activeAdBreak: null,
      upNextItem: null,
      upNextCountdownSec: 0,
    };

    const pct = s.durationSec > 0 ? Math.min(100, Math.round((s.positionSec / s.durationSec) * 100)) : 0;

    root.innerHTML = `
      <style>
        .stage {
          background: #020617; border: 1px solid #334155; border-radius: 10px;
          padding: 1.15rem; color: #f8fafc; font-family: system-ui, sans-serif;
        }
        .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; }
        .pill {
          font-size: 0.75rem; font-weight: 700; padding: 0.2rem 0.55rem; border-radius: 999px;
          background: ${s.isLive ? '#dc2626' : '#1e293b'}; color: #fff;
        }
        .bar { height: 8px; background: #1e293b; border-radius: 999px; overflow: hidden; margin: 0.75rem 0; }
        .fill { height: 100%; width: ${pct}%; background: #38bdf8; }
        .controls { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
        button {
          padding: 0.45rem 0.8rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600;
        }
        button:focus-visible, button:hover { border-color: #38bdf8; outline: none; }
        .banner {
          margin-top: 0.75rem; padding: 0.55rem 0.75rem; border-radius: 6px;
          background: #1e3a8a; color: #dbeafe; font-size: 0.85rem;
          display: flex; justify-content: space-between; align-items: center;
        }
      </style>
      <div class="stage">
        <div class="topbar">
          <strong>${escapeHtml(s.item?.title || 'Media Player')}</strong>
          <span class="pill">${s.isLive ? 'LIVE' : `${escapeHtml(String(s.status || 'idle').toUpperCase())} · ${escapeHtml(s.playMethod || 'DirectStream')}`}</span>
        </div>
        <div class="bar"><div class="fill"></div></div>
        <div class="controls">
          <button type="button" data-cmd="toggle-play">${s.status === 'playing' ? 'Pause' : 'Play'}</button>
          <button type="button" data-cmd="seek-back">-10s</button>
          <button type="button" data-cmd="seek-forward">+10s</button>
          <button type="button" data-cmd="toggle-cc">CC: ${escapeHtml(s.subtitleTrack || 'off')}</button>
          <button type="button" data-cmd="cycle-rate">Speed: ${escapeHtml(s.playbackRate || 1)}x</button>
          <button type="button" data-cmd="download">Download</button>
          ${
            s.activeSkipSegment
              ? `<button type="button" data-cmd="skip">Skip ${escapeHtml(s.activeSkipSegment.label || 'Segment')}</button>`
              : ''
          }
        </div>
        ${
          s.activeAdBreak
            ? `<div class="banner">Ad Break (${escapeHtml(s.activeAdBreak.remainingSec || 15)}s) — Seek locked</div>`
            : ''
        }
        ${
          s.upNextItem && s.upNextCountdownSec > 0
            ? `<div class="banner"><span>Up Next: ${escapeHtml(s.upNextItem.title)} in ${s.upNextCountdownSec}s</span><button type="button" data-cmd="play-next">Play Next</button></div>`
            : ''
        }
      </div>
    `;

    root.querySelectorAll('button[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-player-action', {
            bubbles: true,
            composed: true,
            detail: { command: btn.getAttribute('data-cmd') },
          }),
        );
      });
    });
  }
}
