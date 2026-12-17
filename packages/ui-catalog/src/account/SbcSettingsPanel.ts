import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

export class SbcSettingsPanel extends BaseElement {
  private _settings: Record<string, unknown> = {};
  private _deviceInfo: Record<string, unknown> = {};

  set settings(val: Record<string, unknown> | null | undefined) { this._settings = val || {}; this.render(); }
  set deviceInfo(val: Record<string, unknown> | null | undefined) { this._deviceInfo = val || {}; this.render(); }
  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const s = this._settings || {};
    const d = this._deviceInfo || {};

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.panel{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border);border-radius:12px;padding:1.15rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.75rem;max-width:560px}
label{display:flex;justify-content:space-between;align-items:center;gap:1rem;font-size:.9rem}
select,button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:6px;padding:.35rem .6rem}
input[type="checkbox"]{accent-color:var(--sbc-primary,#e50914)}
pre{margin:0;background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);padding:.75rem;border-radius:8px;font-size:.76rem;color:var(--sbc-text-secondary);overflow-x:auto}
</style><div class="panel"><label><span>Closed Captions</span><input type="checkbox" data-key="closedCaptions" ${s['closedCaptions'] ? 'checked' : ''} /></label><label><span>Autoplay Next Episode</span><input type="checkbox" data-key="autoplayNext" ${s['autoplayNext'] !== false ? 'checked' : ''} /></label><label><span>Audio Language</span><select data-key="audioLanguage"><option value="en-US" ${s['audioLanguage'] === 'en-US' ? 'selected' : ''}>English (US)</option><option value="ja-JP" ${s['audioLanguage'] === 'ja-JP' ? 'selected' : ''}>Japanese</option><option value="es-419" ${s['audioLanguage'] === 'es-419' ? 'selected' : ''}>Spanish</option></select></label><pre>${escapeHtml(JSON.stringify(d, null, 2))}</pre></div>`;

    root.querySelectorAll('[data-key]').forEach((el) => {
      el.addEventListener('change', () => {
        const input = el as HTMLInputElement | HTMLSelectElement;
        const key = input.getAttribute('data-key');
        const value = input.type === 'checkbox' ? (input as HTMLInputElement).checked : input.value;
        emitComponentEvent(this, 'sbc-setting-change', { key, value });
      });
    });
  }
}
