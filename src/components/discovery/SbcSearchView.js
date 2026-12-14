import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.js';

export function applyVirtualKeyToQuery(currentQuery, key) {
  const base = String(currentQuery || '');
  if (key === 'SPACE') return `${base} `;
  if (key === 'BACKSPACE') return base.slice(0, -1);
  if (key === 'CLEAR') return '';
  return `${base}${key || ''}`;
}

export class SbcSearchView extends BaseElement {
  set query(val) {
    this._query = val || '';
    this.render();
  }

  set results(list) {
    this._results = Array.isArray(list) ? list : [];
    this.render();
  }

  set showVirtualKeyboard(flag) {
    this._showKeyboard = Boolean(flag);
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const query = this._query || '';
    const results = this._results || [];

    root.innerHTML = `
      <style>
        .wrap { font-family: system-ui, sans-serif; color: #f8fafc; display: grid; gap: 0.85rem; }
        input {
          width: 100%; max-width: 420px; padding: 0.6rem 0.75rem; border-radius: 6px;
          border: 1px solid #475569; background: #0f172a; color: #f8fafc; font-size: 0.95rem;
        }
        .results { display: flex; flex-wrap: wrap; gap: 0.6rem; }
        button.item {
          padding: 0.65rem 0.85rem; border-radius: 6px; border: 1px solid #334155;
          background: #1e293b; color: #f8fafc; cursor: pointer;
        }
      </style>
      <div class="wrap">
        <input type="search" value="${escapeHtml(query)}" placeholder="Search catalog..." aria-label="Search catalog" />
        ${this._showKeyboard ? '<sbc-virtual-keyboard></sbc-virtual-keyboard>' : ''}
        <div class="results">
          ${results
            .map(
              (item) =>
                `<button type="button" class="item" data-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</button>`,
            )
            .join('')}
        </div>
      </div>
    `;

    root.querySelector('input')?.addEventListener('input', (e) => {
      this._query = e.target.value;
      emitComponentEvent(this, 'sbc-search', { query: this._query });
    });

    root
      .querySelector('sbc-virtual-keyboard')
      ?.addEventListener('sbc-key-press', (e) => {
        this._query = applyVirtualKeyToQuery(this._query, e.detail?.key);
        emitComponentEvent(this, 'sbc-search', { query: this._query });
        this.render();
      });

    root.querySelectorAll('button.item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const item = results.find((r) => r.id === id);
        emitComponentEvent(this, 'sbc-select-item', { id, item });
      });
    });
  }
}
