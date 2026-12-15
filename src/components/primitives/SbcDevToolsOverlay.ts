import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

/** Diagnostic snapshot of target metadata, feature flags, QoS metrics, and recent events. */
export interface DevToolsSnapshot {
  targetId?: string;
  backendId?: string;
  basePath?: string;
  flags?: Record<string, unknown>;
  qos?: Record<string, unknown>;
  recentEvents?: ReadonlyArray<{ eventName: string; timestamp?: number }>;
}

export class SbcDevToolsOverlay extends BaseElement {
  private _snapshot: DevToolsSnapshot = {};
  private _open = false;

  set snapshot(val: DevToolsSnapshot | null | undefined) {
    this._snapshot = val ?? {};
    this.render();
  }

  set open(val: boolean) {
    this._open = Boolean(val);
    this.render();
  }

  get open(): boolean {
    return this._open;
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const s = this._snapshot;
    const flags = Object.entries(s.flags || {});
    const events = (s.recentEvents || []).slice(-12);

    root.innerHTML = `
      <style>
        .bar { position: fixed; right: 12px; bottom: 12px; z-index: 9999; font-family: ui-monospace, monospace; color: #e2e8f0; }
        .toggle { padding: 0.4rem 0.7rem; border-radius: 6px; border: 1px solid #38bdf8; background: #0f172a; color: #38bdf8; font-weight: 700; cursor: pointer; }
        .drawer { margin-top: 0.45rem; width: 360px; max-height: 420px; overflow: auto; background: rgba(2,6,23,0.96); border: 1px solid #334155; border-radius: 10px; padding: 0.75rem; display: grid; gap: 0.65rem; font-size: 0.75rem; }
        .sec { border-top: 1px solid #1e293b; padding-top: 0.45rem; }
        .row { display: flex; justify-content: space-between; align-items: center; gap: 0.4rem; margin: 0.2rem 0; }
        button.small { padding: 0.2rem 0.45rem; border-radius: 4px; border: 1px solid #475569; background: #1e293b; color: #f8fafc; cursor: pointer; font-size: 0.72rem; }
      </style>
      <div class="bar">
        <button type="button" class="toggle" data-action="toggle">${this._open ? 'Close DevTools' : 'DevTools'}</button>
        ${
          this._open
            ? `<aside class="drawer" role="region" aria-label="Developer Diagnostics Overlay">
                <div><strong>Target:</strong> ${escapeHtml(s.targetId || 'unknown')} · <strong>Backend:</strong> ${escapeHtml(s.backendId || 'unknown')}</div>
                <div><strong>BasePath:</strong> ${escapeHtml(s.basePath || '/')}</div>
                <div class="sec">
                  <strong>Feature Flags</strong>
                  ${flags
                    .map(
                      ([k, v]) => `<div class="row">
                        <span>${escapeHtml(k)}: ${escapeHtml(String(v))}</span>
                        <button type="button" class="small" data-flag="${escapeHtml(k)}">Toggle</button>
                      </div>`,
                    )
                    .join('') || '<div>None</div>'}
                </div>
                <div class="sec">
                  <strong>QoS Snapshot</strong>
                  <pre style="margin:0.2rem 0;white-space:pre-wrap;">${escapeHtml(JSON.stringify(s.qos || {}, null, 2))}</pre>
                </div>
                <div class="sec">
                  <strong>Recent Events (${events.length})</strong>
                  ${events.map((e) => `<div>• ${escapeHtml(e.eventName)}</div>`).join('') || '<div>No events yet</div>'}
                </div>
              </aside>`
            : ''
        }
      </div>
    `;

    root.querySelector('button[data-action="toggle"]')?.addEventListener('click', () => {
      this._open = !this._open;
      this.render();
    });

    root.querySelectorAll('button[data-flag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-flag') || '';
        const currentVal = Boolean((s.flags || {})[key]);
        emitComponentEvent(this, 'sbc-devtools-flag-toggle', { key, value: !currentVal });
      });
    });
  }
}
