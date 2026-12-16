import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';

/** Minimal catalog search match item rendered as a selectable result chip. */
export interface SearchResultItem {
  id: string;
  title: string;
  [key: string]: unknown;
}

export function applyVirtualKeyToQuery(currentQuery: string | undefined, key: string | null | undefined): string {
  const base = String(currentQuery || '');
  if (key === 'SPACE') return `${base} `;
  if (key === 'BACKSPACE') return base.slice(0, -1);
  if (key === 'CLEAR') return '';
  return `${base}${key || ''}`;
}

export class SbcSearchView extends BaseElement {
  private _query = '';
  private _results: ReadonlyArray<SearchResultItem> = [];
  private _showKeyboard = false;

  set query(val: string | null | undefined) {
    this._query = val || '';
    this.render();
  }

  set results(list: ReadonlyArray<SearchResultItem> | null | undefined) {
    this._results = Array.isArray(list) ? list : [];
    this.render();
  }

  set showVirtualKeyboard(flag: boolean) {
    this._showKeyboard = Boolean(flag);
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const query = this._query || '';
    const results = this._results || [];

    root.innerHTML = `
      <style>
        .wrap { font-family: var(--sbc-font-sans, system-ui, sans-serif); color: var(--sbc-text, #fff9ec); display: grid; gap: 0.95rem; }
        input {
          width: 100%; max-width: 440px; padding: 0.68rem 1rem; border-radius: var(--sbc-radius-pill, 999px);
          border: 1px solid var(--sbc-border-strong, rgba(255,42,133,0.48));
          background: var(--sbc-surface, #170d30); color: var(--sbc-text, #fff9ec); font-size: 0.95rem;
        }
        input:focus { outline: none; border-color: var(--sbc-border-accent, #ffd447); box-shadow: var(--sbc-focus-glow, 0 0 0 3px rgba(255,212,71,0.45)); }
        .results { display: flex; flex-wrap: wrap; gap: 0.65rem; }
        button.item {
          padding: 0.68rem 1rem; border-radius: var(--sbc-radius-md, 14px);
          border: 1px solid var(--sbc-border, rgba(255,212,71,0.28));
          background: var(--sbc-surface-alt, #241447); color: var(--sbc-text, #fff9ec); font-weight: 700; cursor: pointer;
          transition: transform var(--sbc-duration-fast, 140ms) var(--sbc-ease-spring, ease), border-color var(--sbc-duration-fast, 140ms) ease;
        }
        button.item:hover, button.item:focus-visible {
          border-color: var(--sbc-border-accent, #ffd447); transform: translateY(-2px); outline: none;
          box-shadow: var(--sbc-card-hover-shadow, 0 12px 24px rgba(255,42,133,0.25));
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
      const target = e.target as HTMLInputElement | null;
      this._query = target?.value || '';
      emitComponentEvent(this, 'sbc-search', { query: this._query });
    });

    root.querySelector('sbc-virtual-keyboard')?.addEventListener('sbc-key-press', (e) => {
      const detail = (e as CustomEvent<{ key?: string }>).detail;
      this._query = applyVirtualKeyToQuery(this._query, detail?.key);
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
