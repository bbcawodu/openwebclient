import { escapeHtml } from './primitives.js';

const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

export class SbcHero extends BaseElement {
  set item(val) {
    this._item = val;
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const item = this._item || {
      id: 'featured-1',
      title: 'Featured Program',
      synopsis: 'Unbranded reference media item composed for browser, Smart TV, and game console clients.',
      rating: 'PG',
      year: 2026,
    };

    root.innerHTML = `
      <style>
        .hero {
          background: linear-gradient(135deg, #0f172a, #1e293b);
          border: 1px solid #334155; border-radius: 10px;
          padding: 1.5rem; color: #f8fafc; font-family: system-ui, sans-serif;
        }
        .meta { font-size: 0.82rem; color: #94a3b8; margin-bottom: 0.4rem; }
        h2 { margin: 0 0 0.5rem; font-size: 1.45rem; }
        p { margin: 0 0 1rem; color: #cbd5e1; max-width: 62ch; font-size: 0.94rem; }
        .actions { display: flex; gap: 0.65rem; flex-wrap: wrap; }
        button {
          padding: 0.55rem 1rem; border-radius: 6px; border: 2px solid transparent;
          font-weight: 600; cursor: pointer;
        }
        button.play { background: #2563eb; color: #fff; }
        button.secondary { background: #0f172a; color: #e2e8f0; border-color: #475569; }
        button:focus-visible, button:hover { border-color: #38bdf8; outline: none; }
      </style>
      <section class="hero">
        <div class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.year || '')}</div>
        <h2>${escapeHtml(item.title)}</h2>
        <p>${escapeHtml(item.synopsis || '')}</p>
        <div class="actions">
          <button type="button" class="play" data-action="play">Play Now</button>
          <button type="button" class="secondary" data-action="details">Details</button>
          <button type="button" class="secondary" data-action="watchlist">+ Watchlist</button>
        </div>
      </section>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-hero-action', {
            bubbles: true,
            composed: true,
            detail: { action: btn.getAttribute('data-action'), item },
          }),
        );
      });
    });
  }
}

export class SbcCarousel extends BaseElement {
  set titleText(val) {
    this._title = val;
    this.render();
  }

  set items(list) {
    this._items = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const title = this._title || this.getAttribute('title') || 'Catalog Rail';
    const items = this._items || [];

    root.innerHTML = `
      <style>
        section { font-family: system-ui, sans-serif; margin-top: 1rem; }
        h3 { margin: 0 0 0.6rem; font-size: 1rem; color: #e2e8f0; }
        .rail {
          display: grid; grid-auto-flow: column; grid-auto-columns: minmax(190px, 220px);
          gap: 0.75rem; overflow-x: auto; padding-bottom: 0.4rem;
        }
        .card {
          text-align: left; background: #0f172a; border: 2px solid #1e293b;
          border-radius: 8px; padding: 0.85rem; color: #f8fafc; cursor: pointer;
        }
        .card:focus-visible, .card:hover { border-color: #38bdf8; outline: none; }
        .badge {
          display: inline-block; font-size: 0.72rem; background: #1e293b;
          color: #7dd3fc; padding: 0.15rem 0.45rem; border-radius: 4px; margin-bottom: 0.4rem;
        }
        .title { font-weight: 600; font-size: 0.92rem; margin-bottom: 0.25rem; }
        .meta { font-size: 0.78rem; color: #94a3b8; }
      </style>
      <section>
        <h3>${escapeHtml(title)}</h3>
        <div class="rail">
          ${items
            .map(
              (item) => `
                <button type="button" class="card" data-id="${escapeHtml(item.id)}">
                  <span class="badge">${escapeHtml(item.kind || 'MEDIA')}</span>
                  <div class="title">${escapeHtml(item.title)}</div>
                  <div class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.durationLabel || '45m')}</div>
                </button>
              `,
            )
            .join('')}
        </div>
      </section>
    `;

    root.querySelectorAll('.card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const item = items.find((entry) => entry.id === id);
        this.dispatchEvent(
          new CustomEvent('sbc-select-item', {
            bubbles: true,
            composed: true,
            detail: { id, item },
          }),
        );
      });
    });
  }
}

export class SbcContentDetails extends BaseElement {
  set item(val) {
    this._item = val;
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const item = this._item;
    if (!item) {
      root.innerHTML = '';
      return;
    }

    const episodes = Array.isArray(item.episodes) ? item.episodes : [];
    root.innerHTML = `
      <style>
        .panel {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1.25rem; color: #f8fafc; font-family: system-ui, sans-serif;
        }
        h2 { margin: 0 0 0.35rem; }
        .meta { color: #94a3b8; font-size: 0.85rem; margin-bottom: 0.75rem; }
        p { color: #cbd5e1; margin: 0 0 1rem; }
        .actions { display: flex; gap: 0.6rem; margin-bottom: 1rem; }
        button {
          padding: 0.5rem 0.9rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600;
        }
        button.primary { background: #2563eb; border-color: #3b82f6; }
        ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.45rem; }
        li button { width: 100%; text-align: left; }
      </style>
      <div class="panel">
        <h2>${escapeHtml(item.title)}</h2>
        <div class="meta">${escapeHtml(item.rating || 'NR')} · ${escapeHtml(item.year || '')} · ${episodes.length} episodes</div>
        <p>${escapeHtml(item.synopsis || '')}</p>
        <div class="actions">
          <button type="button" class="primary" data-action="play">Play</button>
          <button type="button" data-action="watchlist">Toggle Watchlist</button>
        </div>
        <ul>
          ${episodes
            .map(
              (ep) =>
                `<li><button type="button" data-episode="${escapeHtml(ep.id)}">${escapeHtml(ep.title)} (${escapeHtml(ep.durationLabel || '24m')})</button></li>`,
            )
            .join('')}
        </ul>
      </div>
    `;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-details-action', {
            bubbles: true,
            composed: true,
            detail: { action: btn.getAttribute('data-action'), item },
          }),
        );
      });
    });

    root.querySelectorAll('button[data-episode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const epId = btn.getAttribute('data-episode');
        const episode = episodes.find((e) => e.id === epId);
        this.dispatchEvent(
          new CustomEvent('sbc-select-episode', {
            bubbles: true,
            composed: true,
            detail: { item, episode },
          }),
        );
      });
    });
  }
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
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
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
      this.dispatchEvent(
        new CustomEvent('sbc-search', {
          bubbles: true,
          composed: true,
          detail: { query: this._query },
        }),
      );
    });

    root.querySelector('sbc-virtual-keyboard')?.addEventListener('sbc-key-press', (e) => {
      const k = e.detail?.key;
      if (k === 'SPACE') this._query = `${this._query || ''} `;
      else if (k === 'BACKSPACE') this._query = (this._query || '').slice(0, -1);
      else if (k === 'CLEAR') this._query = '';
      else this._query = `${this._query || ''}${k}`;
      this.dispatchEvent(
        new CustomEvent('sbc-search', {
          bubbles: true,
          composed: true,
          detail: { query: this._query },
        }),
      );
      this.render();
    });

    root.querySelectorAll('button.item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const item = results.find((r) => r.id === id);
        this.dispatchEvent(
          new CustomEvent('sbc-select-item', {
            bubbles: true,
            composed: true,
            detail: { id, item },
          }),
        );
      });
    });
  }
}
