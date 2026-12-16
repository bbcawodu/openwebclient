import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';

/** Editable media library metadata record submitted by `SbcMetadataEditor`. */
export interface EditableMetadataItem {
  id: string;
  title: string;
  sortTitle?: string;
  overview?: string;
  rating?: string;
  year?: number | null;
  tmdbId?: string;
  imdbId?: string;
  collectionName?: string;
}

export class SbcMetadataEditor extends BaseElement {
  private _item: EditableMetadataItem = { id: '', title: '' };

  set item(val: EditableMetadataItem | null | undefined) {
    this._item = val ?? { id: '', title: '' };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const it = this._item;

    root.innerHTML = `
      <style>
        .editor { background:${SBC_DESIGN_TOKENS.surface}; border:1px solid ${SBC_DESIGN_TOKENS.border}; border-radius:${SBC_DESIGN_TOKENS.radiusMd}; padding:1rem; max-width:540px; color:${SBC_DESIGN_TOKENS.text}; font-family:${SBC_DESIGN_TOKENS.fontSans}; display:grid; gap:0.6rem; }
        input, textarea { width:100%; box-sizing:border-box; padding:0.45rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:1px solid ${SBC_DESIGN_TOKENS.borderStrong}; background:${SBC_DESIGN_TOKENS.surfaceAlt}; color:${SBC_DESIGN_TOKENS.text}; }
        .row { display:flex; gap:0.5rem; flex-wrap:wrap; }
        button { padding:0.45rem 0.85rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:none; background:${SBC_DESIGN_TOKENS.primary}; color:#fff; font-weight:600; cursor:pointer; }
        button.sec { background:${SBC_DESIGN_TOKENS.surfaceAlt}; border:1px solid ${SBC_DESIGN_TOKENS.borderStrong}; }
      </style>
      <form class="editor" aria-label="${escapeHtml(tComponent('metadata.editor', 'Edit Item Metadata'))}">
        <strong>Edit Metadata (${escapeHtml(it.id || 'item')})</strong>
        <input name="title" value="${escapeHtml(it.title)}" placeholder="Title" required />
        <input name="sortTitle" value="${escapeHtml(it.sortTitle || '')}" placeholder="Sort title" />
        <textarea name="overview" rows="3" placeholder="Synopsis / Overview">${escapeHtml(it.overview || '')}</textarea>
        <div class="row">
          <input name="rating" value="${escapeHtml(it.rating || '')}" placeholder="Rating (TV-14)" style="flex:1;" />
          <input name="year" value="${escapeHtml(it.year ?? '')}" placeholder="Year" style="flex:1;" />
        </div>
        <div class="row">
          <input name="tmdbId" value="${escapeHtml(it.tmdbId || '')}" placeholder="TMDB ID" style="flex:1;" />
          <input name="imdbId" value="${escapeHtml(it.imdbId || '')}" placeholder="IMDb ID" style="flex:1;" />
        </div>
        <input name="collectionName" value="${escapeHtml(it.collectionName || '')}" placeholder="Collection / BoxSet" />
        <div class="row">
          <button type="submit">Save Metadata</button>
          <button type="button" class="sec" data-action="identify">Identify via TMDB/IMDb</button>
          <button type="button" class="sec" data-action="refresh-images">Refresh Images</button>
        </div>
      </form>
    `;

    const collect = (): EditableMetadataItem => {
      const val = (name: string): string =>
        (root.querySelector(`[name="${name}"]`) as HTMLInputElement | HTMLTextAreaElement | null)?.value || '';
      const rawYear = Number.parseInt(val('year'), 10);
      return {
        id: it.id,
        title: val('title'),
        sortTitle: val('sortTitle'),
        overview: val('overview'),
        rating: val('rating'),
        year: Number.isFinite(rawYear) ? rawYear : null,
        tmdbId: val('tmdbId'),
        imdbId: val('imdbId'),
        collectionName: val('collectionName'),
      };
    };

    root.querySelector('form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      emitComponentEvent(this, 'sbc-metadata-action', { action: 'save', item: collect() });
    });
    root.querySelector('button[data-action="identify"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-metadata-action', { action: 'identify', item: collect() });
    });
    root.querySelector('button[data-action="refresh-images"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-metadata-action', { action: 'refresh-images', id: it.id });
    });
  }
}
