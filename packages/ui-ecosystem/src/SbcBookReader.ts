import { decodeBookArchive, type DecodeBookArchiveOptions } from '@openwebclient/media-books';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';
import {
  computeReaderStep,
  renderReaderPagesHtml,
  resolveStageKeyCommand,
  type BookReaderState,
} from './bookReaderHelpers.ts';

export type { BookReaderPage, BookReaderState } from './bookReaderHelpers.ts';

export class SbcBookReader extends BaseElement {
  private _state: BookReaderState = {
    title: 'Document',
    pages: [],
    currentPage: 0,
    zoomPct: 100,
    readingMode: 'single',
    readingDirection: 'ltr',
  };
  private _revokeArchive: (() => void) | null = null;
  private _pendingFocusSelector: string | null = null;
  private _onHostKeyDown: ((e: KeyboardEvent) => void) | null = null;

  set bookState(val: BookReaderState | null | undefined) {
    this._state = val
      ? { currentPage: 0, zoomPct: 100, readingMode: 'single', readingDirection: 'ltr', ...val }
      : { title: 'Document', pages: [], currentPage: 0, readingDirection: 'ltr' };
    this.render();
  }

  get bookState(): BookReaderState {
    return this._state;
  }

  async loadArchive(input: Uint8Array | ArrayBuffer, options?: DecodeBookArchiveOptions): Promise<BookReaderState> {
    this._revokeArchive?.();
    this._revokeArchive = null;

    const decoded = await decodeBookArchive(input, options);
    this._revokeArchive = decoded.revoke;
    this.bookState = decoded.state;

    emitComponentEvent(this, 'sbc-reader-loaded', {
      title: decoded.state.title,
      format: decoded.state.format,
      totalPages: decoded.state.pages.length,
    });
    return this._state;
  }

  connectedCallback(): void {
    if (!this._onHostKeyDown) {
      this._onHostKeyDown = (e: KeyboardEvent) => this._handleKeyDown(e);
      this.addEventListener?.('keydown', this._onHostKeyDown as EventListener);
    }
    this.render();
  }

  override disconnectedCallback(): void {
    if (this._onHostKeyDown) {
      this.removeEventListener?.('keydown', this._onHostKeyDown as EventListener);
      this._onHostKeyDown = null;
    }
    this._revokeArchive?.();
    this._revokeArchive = null;
    super.disconnectedCallback();
  }

  private _navigate(nextPage: number, focusSelector?: string): void {
    const total = Math.max(1, this._state.pages.length);
    const clamped = Math.max(0, Math.min(total - 1, nextPage));

    this._pendingFocusSelector = focusSelector ?? null;
    this._state = { ...this._state, currentPage: clamped };
    this.render();

    emitComponentEvent(this, 'sbc-reader-progress', {
      page: clamped,
      totalPages: total,
      pct: Math.round(((clamped + 1) / total) * 100),
    });
  }

  private _handleKeyDown(e: KeyboardEvent): void {
    const root = this.shadowRoot;
    const active = root?.activeElement as HTMLElement | null;
    if (!active || active.dataset?.['readerStage'] !== 'true') return;

    const cmd = resolveStageKeyCommand(e.key, this._state);
    if (!cmd) return;

    e.preventDefault();
    e.stopPropagation();

    if (cmd.kind === 'page') {
      this._navigate(cmd.nextPage, '[data-reader-stage="true"]');
    } else if (cmd.kind === 'zoom') {
      this._pendingFocusSelector = '[data-reader-stage="true"]';
      this._state = { ...this._state, zoomPct: cmd.zoomPct };
      this.render();
    }
  }

  private _restoreFocus(root: ShadowRoot): void {
    const selector = this._pendingFocusSelector;
    this._pendingFocusSelector = null;
    if (!selector) return;

    let target = root.querySelector<HTMLElement>(selector);
    if (target && 'disabled' in target && (target as HTMLButtonElement).disabled) {
      const fallback = selector.includes('prev') ? 'button[data-action="next"]' : 'button[data-action="prev"]';
      target = root.querySelector<HTMLElement>(fallback) ?? root.querySelector<HTMLElement>('[data-reader-stage="true"]');
    }
    target?.focus?.();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const st = this._state;
    const total = Math.max(1, st.pages.length);
    const pageIdx = Math.max(0, Math.min(total - 1, st.currentPage ?? 0));

    const zoom = Math.max(50, Math.min(250, st.zoomPct ?? 100));
    const dir = st.readingDirection === 'rtl' ? 'rtl' : 'ltr';
    const mode = st.readingMode ?? 'single';
    const pageOptions = Array.from({ length: total }, (_, idx) =>
      `<option value="${idx}"${idx === pageIdx ? ' selected' : ''}>Page ${idx + 1} / ${total}</option>`,
    ).join('');

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.reader{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:10px;padding:1rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.75rem}
.bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem}
.page{background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);border-radius:6px;padding:1rem;min-height:220px;font-size:${zoom}%;line-height:1.55;outline:none;display:grid;gap:.85rem;grid-template-columns:${mode === 'spread' ? 'repeat(auto-fit,minmax(280px,1fr))' : '1fr'}}
.page:focus-visible{border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow)}
.sheet{display:grid;gap:.45rem;justify-items:center}
.chapter{margin:0;font-size:.9rem;color:var(--sbc-text-muted);justify-self:start}
.sheet-img{max-width:100%;width:min(100%,${Math.round(7.6 * zoom)}px);border-radius:6px;display:block}
.meta,.hint{color:var(--sbc-text-muted);font-size:.78rem;font-variant-numeric:tabular-nums}
button,select{padding:.4rem .72rem;border-radius:6px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font:600 .82rem/1.2 inherit}
button:hover:not(:disabled),select:hover{background:var(--sbc-surface-elevated)}
button:disabled{opacity:.42;cursor:not-allowed}
</style><section class="reader" aria-label="${escapeHtml(tComponent('reader.title', 'Book & Comic Reader'))}"><div class="bar"><div><strong>${escapeHtml(st.title)}</strong><span class="meta"> · ${escapeHtml((st.format || 'epub').toUpperCase())} · ${dir.toUpperCase()} · Page ${pageIdx + 1}/${total} · ${zoom}%</span></div><div class="bar"><button type="button" data-action="prev" data-focusable="true" ${pageIdx === 0 ? 'disabled' : ''}>Prev</button><button type="button" data-action="next" data-focusable="true" ${pageIdx >= total - 1 ? 'disabled' : ''}>Next</button><select data-action="jump" data-focusable="true" aria-label="Jump to page">${pageOptions}</select><button type="button" data-action="mode" data-focusable="true">${mode === 'spread' ? 'Single' : 'Spread'}</button><button type="button" data-action="dir" data-focusable="true">${dir.toUpperCase()}</button><button type="button" data-action="zoom-out" data-focusable="true" aria-label="Zoom out">-</button><button type="button" data-action="zoom-in" data-focusable="true" aria-label="Zoom in">+</button><button type="button" data-action="close" data-focusable="true">Close</button></div></div><article class="page" tabindex="0" data-focusable="true" data-reader-stage="true" role="region" aria-label="Comic reading stage: Left and Right arrows turn pages, Up returns to toolbar">${renderReaderPagesHtml(st.pages, pageIdx, mode, dir)}</article><div class="hint">LRUD Controls: Focus page stage → ${dir === 'rtl' ? '← Next / → Prev (RTL Manga)' : '→ Next / ← Prev (LTR)'} · Enter Next · ↑ Toolbar</div></section>`;

    root.querySelector<HTMLSelectElement>('select[data-action="jump"]')?.addEventListener('change', (ev) => {
      const val = Number((ev.target as HTMLSelectElement).value);
      if (Number.isFinite(val)) this._navigate(val, 'select[data-action="jump"]');
    });

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.getAttribute('data-action');
        if (act === 'prev' || act === 'next') {
          this._navigate(computeReaderStep(pageIdx, total, act === 'prev' ? -1 : 1, mode), `button[data-action="${act}"]`);
          return;
        }
        if (act === 'close') { emitComponentEvent(this, 'sbc-reader-close', { page: pageIdx }); return; }

        this._pendingFocusSelector = `button[data-action="${act}"]`;
        if (act === 'mode') this._state = { ...st, readingMode: mode === 'spread' ? 'single' : 'spread' };
        else if (act === 'dir') this._state = { ...st, readingDirection: dir === 'rtl' ? 'ltr' : 'rtl' };
        else if (act === 'zoom-in') this._state = { ...st, zoomPct: Math.min(250, zoom + 15) };
        else if (act === 'zoom-out') this._state = { ...st, zoomPct: Math.max(50, zoom - 15) };
        this.render();
      });
    });

    this._restoreFocus(root);
  }
}
