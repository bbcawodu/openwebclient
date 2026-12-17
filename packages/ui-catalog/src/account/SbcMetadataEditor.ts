import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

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

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.editor{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:10px;padding:1rem;max-width:540px;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.6rem}
input,textarea{width:100%;padding:.45rem;border-radius:6px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-deep);color:var(--sbc-text)}
.row{display:flex;gap:.5rem;flex-wrap:wrap}.row input{flex:1}
button{padding:.45rem .85rem;border-radius:6px;border:none;background:var(--sbc-primary);color:#fff;font-weight:700;cursor:pointer}
button.sec{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong)}
</style><form class="editor" aria-label="${escapeHtml(tComponent('metadata.editor', 'Edit Item Metadata'))}"><strong>Edit Metadata (${escapeHtml(it.id || 'item')})</strong><input name="title" value="${escapeHtml(it.title)}" placeholder="Title" required /><input name="sortTitle" value="${escapeHtml(it.sortTitle || '')}" placeholder="Sort title" /><textarea name="overview" rows="3" placeholder="Synopsis / Overview">${escapeHtml(it.overview || '')}</textarea><div class="row"><input name="rating" value="${escapeHtml(it.rating || '')}" placeholder="Rating (TV-14)" /><input name="year" value="${escapeHtml(it.year ?? '')}" placeholder="Year" /></div><div class="row"><input name="tmdbId" value="${escapeHtml(it.tmdbId || '')}" placeholder="TMDB ID" /><input name="imdbId" value="${escapeHtml(it.imdbId || '')}" placeholder="IMDb ID" /></div><input name="collectionName" value="${escapeHtml(it.collectionName || '')}" placeholder="Collection / BoxSet" /><div class="row"><button type="submit">Save Metadata</button><button type="button" class="sec" data-action="identify">Identify via TMDB/IMDb</button><button type="button" class="sec" data-action="refresh-images">Refresh Images</button></div></form>`;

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
