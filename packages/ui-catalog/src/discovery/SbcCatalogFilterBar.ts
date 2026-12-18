import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** Active faceted catalog filter selection emitted on `sbc-catalog-filter`. */
export interface CatalogFilterState {
  audio: 'all' | 'sub' | 'dub';
  mediaType: 'all' | 'series' | 'movie' | 'music';
  season: 'all' | 'winter' | 'spring' | 'summer' | 'fall';
  sort: 'popular' | 'newest' | 'alphabetical';
  genre: string;
}

const DEFAULT_FILTER: CatalogFilterState = {
  audio: 'all',
  mediaType: 'all',
  season: 'all',
  sort: 'popular',
  genre: 'all',
};

const FILTER_CSS = `${SBC_INTERACTIVE_CSS}
:host{display:block;font-family:var(--sbc-font-sans,system-ui,sans-serif);color:var(--sbc-text,#f5f7fa)}
.bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 14px;background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:10px}
label{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sbc-text-muted)}
select,button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:6px;padding:6px 9px;font-size:12px}
button{cursor:pointer;font-weight:700}
select:hover,button:hover{border-color:var(--sbc-border-hover, rgba(255,255,255,.28));background:var(--sbc-surface-elevated)}
`;

/** Faceted catalog filter bar supporting Sub/Dub audio, media type, season, genre & sort. */
export class SbcCatalogFilterBar extends BaseElement {
  #filters: CatalogFilterState = { ...DEFAULT_FILTER };
  #genres: string[] = ['all', 'Action', 'Sci-Fi', 'Drama', 'Comedy', 'Fantasy'];

  set filters(value: Partial<CatalogFilterState>) {
    this.#filters = { ...DEFAULT_FILTER, ...(value || {}) };
    this.render();
  }
  get filters(): CatalogFilterState { return { ...this.#filters }; }

  set genres(value: ReadonlyArray<string>) {
    this.#genres = Array.isArray(value) && value.length > 0 ? [...value] : ['all'];
    this.render();
  }

  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const f = this.#filters;
    const sel = (id: string, opts: ReadonlyArray<[string, string]>, cur: string) =>
      `<select id="${id}">${opts.map(([v, l]) => `<option value="${escapeHtml(v)}" ${cur === v ? 'selected' : ''}>${escapeHtml(l)}</option>`).join('')}</select>`;

    root.innerHTML = `<style>${FILTER_CSS}</style>
      <section class="bar" aria-label="Catalog Filters">
        <strong>${escapeHtml(tComponent('catalog.filters', 'Filters'))}</strong>
        <label>Audio ${sel('f-audio', [['all', 'Sub & Dub'], ['sub', 'Subtitled'], ['dub', 'Dubbed']], f.audio)}</label>
        <label>Type ${sel('f-type', [['all', 'All'], ['series', 'Series'], ['movie', 'Movies'], ['music', 'Music']], f.mediaType)}</label>
        <label>Season ${sel('f-season', [['all', 'All'], ['winter', 'Winter'], ['spring', 'Spring'], ['summer', 'Summer'], ['fall', 'Fall']], f.season)}</label>
        <label>Genre ${sel('f-genre', this.#genres.map((g) => [g, g === 'all' ? 'All Genres' : g]), f.genre)}</label>
        <label>Sort ${sel('f-sort', [['popular', 'Popular'], ['newest', 'Newly Added'], ['alphabetical', 'A-Z']], f.sort)}</label>
        <button id="btn-reset" type="button">Reset</button>
      </section>`;

    const emitChange = () => {
      this.#filters = {
        audio: ((root.querySelector('#f-audio') as HTMLSelectElement | null)?.value as CatalogFilterState['audio']) || 'all',
        mediaType: ((root.querySelector('#f-type') as HTMLSelectElement | null)?.value as CatalogFilterState['mediaType']) || 'all',
        season: ((root.querySelector('#f-season') as HTMLSelectElement | null)?.value as CatalogFilterState['season']) || 'all',
        genre: (root.querySelector('#f-genre') as HTMLSelectElement | null)?.value || 'all',
        sort: ((root.querySelector('#f-sort') as HTMLSelectElement | null)?.value as CatalogFilterState['sort']) || 'popular',
      };
      emitComponentEvent(this, 'sbc-catalog-filter', { ...this.#filters });
    };

    for (const id of ['f-audio', 'f-type', 'f-season', 'f-genre', 'f-sort']) {
      root.querySelector(`#${id}`)?.addEventListener('change', emitChange);
    }
    root.querySelector('#btn-reset')?.addEventListener('click', () => {
      this.#filters = { ...DEFAULT_FILTER };
      emitComponentEvent(this, 'sbc-catalog-filter', { ...this.#filters });
      this.render();
    });
  }
}
