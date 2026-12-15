import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

export interface QosHudMetrics {
  playMethod?: string;
  bitrateKbps?: number;
  bufferSec?: number;
  droppedFrames?: number;
  stalls?: number;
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
    root.innerHTML = `
      <style>
        .hud {
          display: flex; flex-wrap: wrap; gap: 0.65rem; background: rgba(2,6,23,0.85);
          border: 1px solid #334155; border-radius: 6px; padding: 0.35rem 0.65rem;
          color: #94a3b8; font: 500 0.74rem/1.3 ui-monospace, monospace;
        }
        strong { color: #e2e8f0; }
      </style>
      <div class="hud" role="status" aria-label="Playback QoS Metrics">
        <span>Method: <strong>${escapeHtml(m.playMethod || 'DirectPlay')}</strong></span>
        <span>Bitrate: <strong>${Math.round(m.bitrateKbps ?? 0)} kbps</strong></span>
        <span>Buffer: <strong>${(m.bufferSec ?? 0).toFixed(1)}s</strong></span>
        <span>Dropped: <strong>${m.droppedFrames ?? 0}</strong></span>
        <span>Stalls: <strong>${m.stalls ?? 0}</strong></span>
      </div>
    `;
  }
}
