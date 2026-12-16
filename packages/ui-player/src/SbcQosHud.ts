import { BaseElement, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';

/** Real-time playback, codec, and transcode-reason diagnostics rendered in `SbcQosHud`. */
export interface QosHudMetrics {
  playMethod?: string;
  transcodeReasons?: ReadonlyArray<string>;
  container?: string;
  videoCodec?: string;
  audioCodec?: string;
  subtitleRenderer?: string;
  bitrateKbps?: number;
  bufferSec?: number;
  droppedFrames?: number;
  stalls?: number;
}

function resolveMethodColor(playMethod: string): string {
  const lowered = playMethod.toLowerCase();
  if (lowered.includes('transcode')) return '#f59e0b';
  if (lowered.includes('stream')) return '#38bdf8';

  return '#22c55e';
}

export class SbcQosHud extends BaseElement {
  private _metrics: QosHudMetrics = {};

  set metrics(val: QosHudMetrics | null | undefined) {
    this._metrics = val ?? {};
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const m = this._metrics;
    const playMethod = m.playMethod || 'DirectPlay';
    const methodColor = resolveMethodColor(playMethod);
    const codecSummary = [m.container, m.videoCodec, m.audioCodec].filter(Boolean).join(' / ');
    const reasons = Array.isArray(m.transcodeReasons) ? m.transcodeReasons.filter(Boolean) : [];

    const codecHtml = codecSummary
      ? `<span>Codecs: <strong>${escapeHtml(codecSummary)}</strong></span>`
      : '';
    const subtitleHtml = m.subtitleRenderer
      ? `<span>Subs: <strong>${escapeHtml(m.subtitleRenderer)}</strong></span>`
      : '';
    const reasonHtml = reasons.length > 0
      ? `<span class="reason">Why Transcoding: <strong>${escapeHtml(reasons.join(', '))}</strong></span>`
      : '';

    root.innerHTML = `
      <style>
        .hud {
          display: flex; flex-wrap: wrap; align-items: center; gap: 0.65rem; background: rgba(2,6,23,0.88);
          border: 1px solid ${SBC_DESIGN_TOKENS.border}; border-radius: ${SBC_DESIGN_TOKENS.radiusSm}; padding: 0.4rem 0.7rem;
          color: ${SBC_DESIGN_TOKENS.textMuted}; font: 500 0.74rem/1.3 ${SBC_DESIGN_TOKENS.fontMono};
        }
        strong { color: ${SBC_DESIGN_TOKENS.text}; }
        .pill {
          display: inline-block; padding: 0.08rem 0.42rem; border-radius: 999px;
          background: rgba(15,23,42,0.9); border: 1px solid ${methodColor}; color: ${methodColor}; font-weight: 700;
        }
        .reason strong { color: #fbbf24; }
      </style>
      <div class="hud" role="status" aria-label="${escapeHtml(tComponent('player.qos', 'Playback QoS Metrics'))}">
        <span>Method: <span class="pill">${escapeHtml(playMethod)}</span></span>
        ${codecHtml}
        ${subtitleHtml}
        <span>Bitrate: <strong>${Math.round(m.bitrateKbps ?? 0)} kbps</strong></span>
        <span>Buffer: <strong>${(m.bufferSec ?? 0).toFixed(1)}s</strong></span>
        <span>Dropped: <strong>${m.droppedFrames ?? 0}</strong></span>
        <span>Stalls: <strong>${m.stalls ?? 0}</strong></span>
        ${reasonHtml}
      </div>
    `;
  }
}
