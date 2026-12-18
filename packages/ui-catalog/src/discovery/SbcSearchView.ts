import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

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

const SEARCH_ICO = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>';

const SEARCH_CSS = `${SBC_INTERACTIVE_CSS}
.wrap{font-family:var(--sbc-font-sans,system-ui,sans-serif);color:var(--sbc-text,#f5f7fa);display:grid;gap:.85rem}
.bar{position:relative;display:flex;align-items:center;max-width:480px;width:100%}
.ico{position:absolute;inset-inline-start:.85rem;display:inline-flex;color:var(--sbc-text-muted);pointer-events:none}
input{width:100%;padding:.65rem 2.5rem;border-radius:999px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface);color:var(--sbc-text);font:500 .92rem/1.3 inherit}
.kbd-hint,.clear-btn{position:absolute;inset-inline-end:.6rem;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;font:700 .72rem/1 var(--sbc-font-mono,monospace)}
.kbd-hint{padding:.2rem .4rem;color:var(--sbc-text-muted);background:var(--sbc-tint-subtle, rgba(255,255,255,.06));border:1px solid var(--sbc-border);pointer-events:none}
.clear-btn{width:24px;height:24px;border:1px solid var(--sbc-border);background:var(--sbc-tint-subtle, rgba(255,255,255,.08));color:var(--sbc-text-secondary);cursor:pointer}
.clear-btn:hover{background:var(--sbc-tint-hover, rgba(255,255,255,.18));color:#fff}
.meta{font-size:.76rem;font-weight:600;color:var(--sbc-text-muted);font-variant-numeric:tabular-nums}
.results{display:flex;flex-wrap:wrap;gap:.55rem}
button.item{padding:.55rem .9rem;border-radius:10px;border:1px solid var(--sbc-border);background:var(--sbc-surface-alt);color:var(--sbc-text);font:600 .86rem/1.2 inherit;cursor:pointer}
button.item:hover{background:var(--sbc-surface-elevated);border-color:var(--sbc-border-hover, rgba(255,255,255,.28));transform:translateY(-1px)}
`;

export class SbcSearchView extends BaseElement {
  private _query = '';
  private _results: ReadonlyArray<SearchResultItem> = [];
  private _showKeyboard = false;

  set query(val: string | null | undefined) { this._query = val || ''; this.render(); }
  set results(list: ReadonlyArray<SearchResultItem> | null | undefined) { this._results = Array.isArray(list) ? list : []; this.render(); }
  set showVirtualKeyboard(flag: boolean) { this._showKeyboard = Boolean(flag); this.render(); }
  connectedCallback(): void { this.render(); }

  /** Focuses the search input field for instant keyboard navigation (`/` shortcut). */
  focusInput(): void { (this.shadowRoot?.querySelector('input') as HTMLInputElement | null)?.focus?.(); }

  private _clear(): void {
    this._query = '';
    emitComponentEvent(this, 'sbc-search', { query: '' });
    this.render();
    this.focusInput();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const prev = root.querySelector('input') as HTMLInputElement | null;
    const wasFocused = Boolean(prev && root.activeElement === prev);
    const caret = prev?.selectionStart ?? null;
    const query = this._query || '';
    const results = this._results || [];

    root.innerHTML = `<style>${SEARCH_CSS}</style><div class="wrap"><div class="bar"><span class="ico">${SEARCH_ICO}</span><input type="search" value="${escapeHtml(query)}" placeholder="Search titles, genres, streams..." aria-label="Search catalog" />${query ? '<button type="button" class="clear-btn" data-clear="true" aria-label="Clear search">&times;</button>' : '<kbd class="kbd-hint" aria-hidden="true">/</kbd>'}</div><div class="meta">${results.length} ${results.length === 1 ? 'result' : 'results'}${query ? ` for &ldquo;${escapeHtml(query)}&rdquo;` : ''}</div>${this._showKeyboard ? '<sbc-virtual-keyboard></sbc-virtual-keyboard>' : ''}<div class="results">${results.map((item) => `<button type="button" class="item" data-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</button>`).join('')}</div></div>`;

    const input = root.querySelector('input') as HTMLInputElement | null;
    if (wasFocused && input) {
      input.focus?.();
      if (caret !== null) input.setSelectionRange?.(caret, caret);
    }

    input?.addEventListener('input', (e) => {
      this._query = (e.target as HTMLInputElement | null)?.value || '';
      emitComponentEvent(this, 'sbc-search', { query: this._query });
    });
    input?.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Escape' && this._query) this._clear();
    });
    root.querySelector('button[data-clear]')?.addEventListener('click', () => this._clear());

    root.querySelector('sbc-virtual-keyboard')?.addEventListener('sbc-key-press', (e) => {
      this._query = applyVirtualKeyToQuery(this._query, (e as CustomEvent<{ key?: string }>).detail?.key);
      emitComponentEvent(this, 'sbc-search', { query: this._query });
      this.render();
    });
    root.querySelectorAll('button.item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        emitComponentEvent(this, 'sbc-select-item', { id, item: results.find((r) => r.id === id) });
      });
    });
  }
}
