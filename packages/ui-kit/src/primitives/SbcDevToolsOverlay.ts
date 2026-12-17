import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';
import {
  DEVTOOLS_OVERLAY_STYLES,
  DEVTOOLS_SLIDERS_SVG,
  renderDevToolsPillGroup,
  type DevToolsOptionItem,
} from './devToolsStyles.ts';

export type { DevToolsOptionItem } from './devToolsStyles.ts';

/** Diagnostic snapshot of theme, target, backend source, feature flags, QoS metrics, and recent events. */
export interface DevToolsSnapshot {
  targetId?: string;
  targetOptions?: ReadonlyArray<DevToolsOptionItem>;
  themeId?: string;
  themeOptions?: ReadonlyArray<DevToolsOptionItem>;
  backendId?: string;
  backendFlavor?: string;
  backendOptions?: ReadonlyArray<DevToolsOptionItem>;
  capabilitySummary?: string;
  route?: string;
  basePath?: string;
  flags?: Record<string, unknown>;
  qos?: Record<string, unknown>;
  recentEvents?: ReadonlyArray<{ eventName: string; timestamp?: number }>;
}

export class SbcDevToolsOverlay extends BaseElement {
  private _snapshot: DevToolsSnapshot = {};
  private _open = false;
  private _compact = false;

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

  set compact(val: boolean) {
    const next = Boolean(val);
    if (this._compact === next) return;
    this._compact = next;
    this.toggleAttribute?.('compact', next);
    this.render();
  }

  get compact(): boolean {
    return this._compact;
  }

  connectedCallback(): void {
    if (this.hasAttribute?.('compact')) this._compact = true;
    this.render();
  }

  private setOpenState(next: boolean): void {
    this._open = next;
    this.render();
    emitComponentEvent(this, 'sbc-devtools-toggle', { open: this._open });
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const s = this._snapshot;
    const flags = Object.entries(s.flags || {});
    const events = (s.recentEvents || []).slice(-10);
    const themeGroup = renderDevToolsPillGroup('theme', 'Theme Preset', s.themeId, s.themeOptions);
    const targetGroup = renderDevToolsPillGroup('target', 'Device Target', s.targetId, s.targetOptions);
    const sourceGroup = renderDevToolsPillGroup('source', 'Backend Source', s.backendFlavor, s.backendOptions);

    const triggerInner = this._compact
      ? DEVTOOLS_SLIDERS_SVG
      : `<span class="trigger-dot" aria-hidden="true"></span><span>${this._open ? 'Close Lab' : 'DevTools'}</span><span class="kbd">Shift+D</span>`;

    root.innerHTML = `
      <style>${DEVTOOLS_OVERLAY_STYLES}</style>
      <button type="button" class="trigger ${this._compact ? 'compact' : ''}" data-action="toggle" data-focusable="true" aria-expanded="${this._open ? 'true' : 'false'}" aria-label="Open Developer Tools (Shift+D)" title="Developer Tools (Shift+D)">
        ${triggerInner}
      </button>
      ${
        this._open
          ? `<div class="backdrop" data-action="close"></div>
            <aside class="drawer" role="dialog" aria-modal="true" aria-label="Developer Diagnostics & Runtime Controls">
              <div class="drawer-head">
                <div>
                  <h2 class="drawer-title">OpenClient DevTools</h2>
                  <div class="drawer-sub">${escapeHtml(s.capabilitySummary || `${s.targetId || 'desktop-web'} · ${s.backendId || 'local'}`)}</div>
                </div>
                <button type="button" class="close-btn" data-action="close" data-focusable="true">Close</button>
              </div>
              ${themeGroup}
              ${targetGroup}
              ${sourceGroup}
              <div class="sec">
                <span class="sec-label">Feature Flags</span>
                ${
                  flags
                    .map(
                      ([k, v]) => `<div class="row"><span>${escapeHtml(k)}: <strong>${escapeHtml(String(v))}</strong></span><button type="button" class="flag-btn" data-focusable="true" data-flag="${escapeHtml(k)}">Toggle</button></div>`,
                    )
                    .join('') || '<div class="meta-box">No active feature flags</div>'
                }
              </div>
              <div class="sec">
                <span class="sec-label">Runtime Telemetry</span>
                <div class="meta-box">
                  <div><strong>Target:</strong> ${escapeHtml(s.targetId || 'unknown')} · <strong>Backend:</strong> ${escapeHtml(s.backendId || 'unknown')}</div>
                  <div><strong>Route:</strong> ${escapeHtml(s.route || '/')} · <strong>Base:</strong> ${escapeHtml(s.basePath || '/')}</div>
                  <pre>${escapeHtml(JSON.stringify(s.qos || {}, null, 2))}</pre>
                </div>
              </div>
              <div class="sec">
                <span class="sec-label">Recent Events (${events.length})</span>
                <div class="meta-box">${events.map((e) => `<div>• ${escapeHtml(e.eventName)}</div>`).join('') || 'No events recorded yet'}</div>
              </div>
            </aside>`
          : ''
      }
    `;

    root.querySelector('button[data-action="toggle"]')?.addEventListener('click', () => {
      this.setOpenState(!this._open);
    });

    root.querySelectorAll('[data-action="close"]').forEach((el) => {
      el.addEventListener('click', () => this.setOpenState(false));
    });

    root.querySelectorAll('button[data-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const themeId = btn.getAttribute('data-theme') || '';
        if (themeId) emitComponentEvent(this, 'sbc-devtools-theme-change', { themeId });
      });
    });

    root.querySelectorAll('button[data-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target') || '';
        if (targetId) emitComponentEvent(this, 'sbc-devtools-target-change', { targetId });
      });
    });

    root.querySelectorAll('button[data-source]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const flavor = btn.getAttribute('data-source') || '';
        if (flavor) emitComponentEvent(this, 'sbc-devtools-source-change', { flavor });
      });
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
