import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';

/** Album tracklist, time-synced lyrics, and audiobook chapter markers for `SbcMusicHub`. */
export interface MusicHubState {
  albumTitle?: string;
  artistName?: string;
  tracks: ReadonlyArray<{ id: string; title: string; durationLabel?: string }>;
  lyrics?: ReadonlyArray<{ timeSec: number; text: string }>;
  chapters?: ReadonlyArray<{ id: string; title: string; startSec: number }>;
  currentTimeSec?: number;
}

export class SbcMusicHub extends BaseElement {
  private _state: MusicHubState = { tracks: [] };
  private _tab: 'tracks' | 'lyrics' | 'chapters' = 'tracks';

  set musicState(val: MusicHubState | null | undefined) {
    this._state = val ?? { tracks: [] };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const st = this._state;
    const nowSec = st.currentTimeSec ?? 0;

    let bodyHtml = '';
    if (this._tab === 'lyrics') {
      const lines = st.lyrics ?? [];
      bodyHtml = lines.length
        ? lines.map((l) => `<div class="line ${l.timeSec <= nowSec ? 'active' : ''}">${escapeHtml(l.text)}</div>`).join('')
        : '<div class="muted">No synced lyrics available.</div>';
    } else if (this._tab === 'chapters') {
      const chapters = st.chapters ?? [];
      bodyHtml = chapters.length
        ? chapters.map((c) => `<div class="item"><span>${escapeHtml(c.title)}</span><button type="button" data-chapter="${c.startSec}">Jump (${c.startSec}s)</button></div>`).join('')
        : '<div class="muted">No audiobook chapters available.</div>';
    } else {
      bodyHtml = st.tracks.length
        ? st.tracks.map((t) => `<div class="item"><span>${escapeHtml(t.title)} <span class="muted">${escapeHtml(t.durationLabel || '')}</span></span><button type="button" data-play="${escapeHtml(t.id)}">Play</button></div>`).join('')
        : '<div class="muted">No tracks in this album.</div>';
    }

    root.innerHTML = `
      <style>
        .hub { background:${SBC_DESIGN_TOKENS.surface}; border:1px solid ${SBC_DESIGN_TOKENS.border}; border-radius:${SBC_DESIGN_TOKENS.radiusMd}; padding:1rem; color:${SBC_DESIGN_TOKENS.text}; font-family:${SBC_DESIGN_TOKENS.fontSans}; display:grid; gap:0.75rem; }
        .row { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; }
        .item { display:flex; justify-content:space-between; align-items:center; background:${SBC_DESIGN_TOKENS.surfaceAlt}; padding:0.45rem 0.7rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; }
        .line { padding:0.2rem 0; color:${SBC_DESIGN_TOKENS.textMuted}; } .line.active { color:${SBC_DESIGN_TOKENS.accent}; font-weight:700; }
        .muted { color:${SBC_DESIGN_TOKENS.textMuted}; font-size:0.82rem; }
        button { padding:0.35rem 0.7rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:1px solid ${SBC_DESIGN_TOKENS.borderStrong}; background:${SBC_DESIGN_TOKENS.surfaceAlt}; color:${SBC_DESIGN_TOKENS.text}; cursor:pointer; font-weight:600; }
        button.tab-active { background:${SBC_DESIGN_TOKENS.primary}; border-color:${SBC_DESIGN_TOKENS.accent}; }
      </style>
      <section class="hub" aria-label="${escapeHtml(tComponent('music.hub', 'Music & Audiobook Hub'))}">
        <div class="row">
          <div><strong>${escapeHtml(st.albumTitle || 'Music Library')}</strong> <span class="muted">${escapeHtml(st.artistName || '')}</span></div>
          <button type="button" data-action="instant-mix">Instant Mix</button>
        </div>
        <div class="row">
          <button type="button" class="${this._tab === 'tracks' ? 'tab-active' : ''}" data-tab="tracks">Tracks</button>
          <button type="button" class="${this._tab === 'lyrics' ? 'tab-active' : ''}" data-tab="lyrics">Synced Lyrics</button>
          <button type="button" class="${this._tab === 'chapters' ? 'tab-active' : ''}" data-tab="chapters">Chapters</button>
        </div>
        <div style="display:grid;gap:0.4rem;">${bodyHtml}</div>
      </section>
    `;

    root.querySelectorAll('button[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        this._tab = (b.getAttribute('data-tab') as 'tracks' | 'lyrics' | 'chapters') || 'tracks';
        this.render();
      }),
    );

    root.querySelector('button[data-action="instant-mix"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-music-action', { action: 'instant-mix', artistName: st.artistName });
    });

    root.querySelectorAll('button[data-play]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-music-action', { action: 'play-track', trackId: b.getAttribute('data-play') });
      }),
    );
    root.querySelectorAll('button[data-chapter]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-music-action', { action: 'seek-chapter', startSec: Number(b.getAttribute('data-chapter') || 0) });
      }),
    );
  }
}
