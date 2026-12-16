import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';

export class SbcSettingsPanel extends BaseElement {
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

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const s = this._settings || {};
    const d = this._deviceInfo || {};

    root.innerHTML = `
      <style>
        .panel {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1.15rem; color: #f8fafc; font-family: system-ui, sans-serif;
          display: grid; gap: 0.75rem; max-width: 560px;
        }
        label { display: flex; justify-content: space-between; align-items: center; gap: 1rem; font-size: 0.9rem; }
        select, button {
          background: #1e293b; color: #f8fafc; border: 1px solid #475569;
          border-radius: 6px; padding: 0.35rem 0.6rem;
        }
        pre {
          margin: 0; background: #020617; padding: 0.75rem; border-radius: 6px;
          font-size: 0.78rem; color: #7dd3fc; overflow-x: auto;
        }
      </style>
      <div class="panel">
        <label>
          <span>Closed Captions</span>
          <input type="checkbox" data-key="closedCaptions" ${s['closedCaptions'] ? 'checked' : ''} />
        </label>
        <label>
          <span>Autoplay Next Episode</span>
          <input type="checkbox" data-key="autoplayNext" ${s['autoplayNext'] !== false ? 'checked' : ''} />
        </label>
        <label>
          <span>Audio Language</span>
          <select data-key="audioLanguage">
            <option value="en-US" ${s['audioLanguage'] === 'en-US' ? 'selected' : ''}>English (US)</option>
            <option value="ja-JP" ${s['audioLanguage'] === 'ja-JP' ? 'selected' : ''}>Japanese</option>
            <option value="es-419" ${s['audioLanguage'] === 'es-419' ? 'selected' : ''}>Spanish</option>
          </select>
        </label>
        <pre>${escapeHtml(JSON.stringify(d, null, 2))}</pre>
      </div>
    `;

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
