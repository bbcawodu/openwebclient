import { decodeBookArchive, type DecodeBookArchiveOptions } from '@openwebclient/media-books';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';

/** Decoded book or comic page list, active page index, zoom percentage, and layout mode. */
export interface BookReaderState {
  title: string;
  format?: 'epub' | 'pdf' | 'cbz' | 'cbr';
  pages: ReadonlyArray<{ index: number; text?: string; imageUrl?: string; chapterTitle?: string }>;
  currentPage?: number;
  zoomPct?: number;
  readingMode?: 'single' | 'spread' | 'scroll';
}

export class SbcBookReader extends BaseElement {
  private _state: BookReaderState = { title: 'Document', pages: [], currentPage: 0, zoomPct: 100, readingMode: 'single' };
  private _revokeArchive: (() => void) | null = null;

  set bookState(val: BookReaderState | null | undefined) {
    this._state = val ? { currentPage: 0, zoomPct: 100, readingMode: 'single', ...val } : { title: 'Document', pages: [], currentPage: 0 };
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
    this.render();
  }

  override disconnectedCallback(): void {
    this._revokeArchive?.();
    this._revokeArchive = null;
    super.disconnectedCallback();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const st = this._state;
    const total = Math.max(1, st.pages.length);
    const pageIdx = Math.max(0, Math.min(total - 1, st.currentPage ?? 0));
    const page = st.pages[pageIdx];
    const zoom = Math.max(50, Math.min(250, st.zoomPct ?? 100));

    root.innerHTML = `
      <style>
        .reader { background:${SBC_DESIGN_TOKENS.surface}; border:1px solid ${SBC_DESIGN_TOKENS.border}; border-radius:${SBC_DESIGN_TOKENS.radiusMd}; padding:1rem; color:${SBC_DESIGN_TOKENS.text}; font-family:${SBC_DESIGN_TOKENS.fontSans}; display:grid; gap:0.75rem; }
        .bar { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; }
        .page { background:${SBC_DESIGN_TOKENS.surfaceDeep}; border:1px solid ${SBC_DESIGN_TOKENS.border}; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; padding:1.25rem; min-height:180px; font-size:${zoom}%; line-height:1.55; }
        .meta { color:${SBC_DESIGN_TOKENS.textMuted}; font-size:0.8rem; }
        button { padding:0.4rem 0.75rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:1px solid ${SBC_DESIGN_TOKENS.borderStrong}; background:${SBC_DESIGN_TOKENS.surfaceAlt}; color:${SBC_DESIGN_TOKENS.text}; cursor:pointer; font-weight:600; }
      </style>
      <section class="reader" aria-label="${escapeHtml(tComponent('reader.title', 'Book & Comic Reader'))}">
        <div class="bar">
          <div>
            <strong>${escapeHtml(st.title)}</strong>
            <span class="meta"> · ${escapeHtml((st.format || 'epub').toUpperCase())} · Page ${pageIdx + 1}/${total} · ${zoom}%</span>
          </div>
          <div class="bar">
            <button type="button" data-action="prev" ${pageIdx === 0 ? 'disabled' : ''}>Prev</button>
            <button type="button" data-action="next" ${pageIdx >= total - 1 ? 'disabled' : ''}>Next</button>
            <button type="button" data-action="zoom-out">-</button>
            <button type="button" data-action="zoom-in">+</button>
            <button type="button" data-action="close">Close</button>
          </div>
        </div>
        <article class="page">
          ${page?.chapterTitle ? `<h4>${escapeHtml(page.chapterTitle)}</h4>` : ''}
          ${page?.imageUrl ? `<img src="${escapeHtml(page.imageUrl)}" alt="Page ${pageIdx + 1}" style="max-width:100%;border-radius:4px;" />` : `<p>${escapeHtml(page?.text || 'No pages loaded.')}</p>`}
        </article>
      </section>
    `;

    const navigate = (nextPage: number): void => {
      this._state = { ...st, currentPage: nextPage };
      this.render();
      emitComponentEvent(this, 'sbc-reader-progress', { page: nextPage, totalPages: total, pct: Math.round(((nextPage + 1) / total) * 100) });
    };
    root.querySelector('button[data-action="prev"]')?.addEventListener('click', () => navigate(Math.max(0, pageIdx - 1)));
    root.querySelector('button[data-action="next"]')?.addEventListener('click', () => navigate(Math.min(total - 1, pageIdx + 1)));
    root.querySelector('button[data-action="zoom-in"]')?.addEventListener('click', () => { this._state = { ...st, zoomPct: Math.min(250, zoom + 15) }; this.render(); });
    root.querySelector('button[data-action="zoom-out"]')?.addEventListener('click', () => { this._state = { ...st, zoomPct: Math.max(50, zoom - 15) }; this.render(); });
    root.querySelector('button[data-action="close"]')?.addEventListener('click', () => emitComponentEvent(this, 'sbc-reader-close', { page: pageIdx }));
  }
}
