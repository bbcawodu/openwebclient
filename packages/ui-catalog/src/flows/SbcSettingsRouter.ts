import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

const SETTINGS_TABS = [
  { id: 'general', label: 'General & Locale' },
  { id: 'playback', label: 'Audio & Captions' },
  { id: 'privacy', label: 'History & Privacy' },
  { id: 'legal', label: 'Legal & Diagnostics' },
] as const;

export class SbcSettingsRouter extends BaseElement {
  private _tab = 'general';
  private _settings: Record<string, unknown> = {};
  private _deviceInfo: Record<string, unknown> = {};

  set settings(val: Record<string, unknown> | null | undefined) {
    this._settings = val || {};
    this.render();
  }

  set deviceInfo(val: Record<string, unknown> | null | undefined) {
    this._deviceInfo = val || {};
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  renderActivePane(s: Record<string, unknown>): string {
    if (this._tab === 'general') {
      return `<label>App Language:
        <select data-setting="appLanguage">
          <option value="en-US" ${s['appLanguage'] === 'en-US' ? 'selected' : ''}>English (US)</option>
          <option value="es-419" ${s['appLanguage'] === 'es-419' ? 'selected' : ''}>Español (LatAm)</option>
          <option value="fr-FR" ${s['appLanguage'] === 'fr-FR' ? 'selected' : ''}>Français</option>
          <option value="ja-JP" ${s['appLanguage'] === 'ja-JP' ? 'selected' : ''}>日本語</option>
          <option value="ar-SA" ${s['appLanguage'] === 'ar-SA' ? 'selected' : ''}>العربية (RTL)</option>
        </select>
      </label>`;
    }

    if (this._tab === 'playback') {
      return `
        <label><input type="checkbox" data-setting="closedCaptions" ${s['closedCaptions'] ? 'checked' : ''} /> Enable Closed Captions</label>
        <label><input type="checkbox" data-setting="autoplayNext" ${s['autoplayNext'] !== false ? 'checked' : ''} /> Autoplay Next Episode</label>
      `;
    }

    if (this._tab === 'privacy') {
      return `<div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
        <button type="button" class="act" data-privacy="clear-watch-history">Clear Watch History</button>
        <button type="button" class="act" data-privacy="clear-search-history">Clear Search History</button>
        <button type="button" class="act" data-privacy="do-not-sell">Do Not Sell My Data Preferences</button>
      </div>`;
    }

    return `<div>MIT Open-Source Reference Client — Terms of Service &amp; Privacy Notice.</div>
      <pre>${escapeHtml(JSON.stringify(this._deviceInfo, null, 2))}</pre>`;
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.wrap{display:grid;gap:.85rem;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.tabs{display:flex;gap:.45rem;flex-wrap:wrap}
.tabs button{padding:.45rem .8rem;border-radius:8px;border:1px solid var(--sbc-border);background:var(--sbc-surface);color:var(--sbc-text-secondary);cursor:pointer;font-weight:700}
.tabs button.active{background:var(--sbc-primary);border-color:transparent;color:var(--sbc-on-primary,#fff)}
.pane{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem;display:grid;gap:.7rem}
select,button.act{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:8px;padding:.4rem .65rem;cursor:pointer}
pre{margin:0;background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);padding:.7rem;border-radius:8px;color:var(--sbc-text-secondary);font-size:.78rem;overflow-x:auto}
</style><div class="wrap"><div class="tabs" role="tablist">${SETTINGS_TABS.map((t) => `<button type="button" role="tab" aria-selected="${t.id === this._tab ? 'true' : 'false'}" class="${t.id === this._tab ? 'active' : ''}" data-tab="${t.id}">${escapeHtml(t.label)}</button>`).join('')}</div><div class="pane" role="tabpanel">${this.renderActivePane(this._settings || {})}</div></div>`;

    root.querySelectorAll('button[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._tab = btn.getAttribute('data-tab') || 'general';
        this.render();
      });
    });

    root.querySelectorAll('[data-setting]').forEach((el) => {
      el.addEventListener('change', () => {
        const input = el as HTMLInputElement | HTMLSelectElement;
        emitComponentEvent(this, 'sbc-setting-change', {
          key: input.getAttribute('data-setting'),
          value: input.type === 'checkbox' ? (input as HTMLInputElement).checked : input.value,
        });
      });
    });

    root.querySelectorAll('button[data-privacy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-privacy-action', { action: btn.getAttribute('data-privacy') });
      });
    });
  }
}
