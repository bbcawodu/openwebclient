import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** Viewer comment or review entry with optional star rating and spoiler masking. */
export interface CommunityComment {
  id: string;
  author: string;
  body: string;
  spoiler?: boolean;
  rating?: number;
}

const COMMUNITY_CSS = `${SBC_INTERACTIVE_CSS}
:host{display:block;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.panel{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:14px;padding:16px;display:grid;gap:12px}
.comment{background:var(--sbc-surface-deep);border-radius:8px;padding:10px;display:grid;gap:6px}
.spoiler{filter:blur(5px);user-select:none}
.composer{display:grid;gap:8px}
textarea,select{width:100%;background:var(--sbc-surface-deep);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:8px;padding:8px}
button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:8px;padding:7px 11px;cursor:pointer;font-size:12px;font-weight:700}
button:hover{background:var(--sbc-surface-elevated)}
button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
.muted{color:var(--sbc-text-muted);font-size:12px}
`;

/** Community reviews & spoiler-guarded episode comments Web Component. */
export class SbcCommunityPanel extends BaseElement {
  #itemId = '';
  #comments: CommunityComment[] = [];
  #revealed = new Set<string>();

  set itemId(value: string) { this.#itemId = String(value || ''); this.render(); }
  get itemId(): string { return this.#itemId; }

  set comments(value: ReadonlyArray<CommunityComment>) {
    this.#comments = Array.isArray(value) ? [...value] : [];
    this.render();
  }
  get comments(): ReadonlyArray<CommunityComment> { return this.#comments; }

  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    root.innerHTML = `<style>${COMMUNITY_CSS}</style>
      <section class="panel" aria-label="Community Reviews and Comments">
        <strong>${escapeHtml(tComponent('community.title', 'Community Reviews & Comments'))}</strong>
        <div class="composer">
          <textarea id="comment-body" rows="2" placeholder="Share a review or episode comment..."></textarea>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <select id="comment-rating" style="width:auto">
              <option value="5">5 Stars</option><option value="4">4 Stars</option>
              <option value="3">3 Stars</option><option value="2">2 Stars</option><option value="1">1 Star</option>
            </select>
            <label class="muted"><input id="comment-spoiler" type="checkbox" /> Mark as spoiler</label>
            <button id="btn-post" class="primary" type="button">Post Comment</button>
          </div>
        </div>
        ${this.#comments.length > 0
          ? this.#comments.map((c) => {
              const hidden = Boolean(c.spoiler && !this.#revealed.has(c.id));
              return `<article class="comment">
                <div><strong>${escapeHtml(c.author)}</strong> ${c.rating ? `<span class="muted">(${c.rating}/5)</span>` : ''}</div>
                <p class="${hidden ? 'spoiler' : ''}" style="margin:0">${escapeHtml(c.body)}</p>
                ${hidden ? `<button type="button" data-reveal="${escapeHtml(c.id)}">Reveal Spoiler</button>` : ''}
              </article>`;
            }).join('')
          : '<div class="muted">No comments yet. Be the first to leave a review.</div>'}
      </section>`;

    root.querySelector('#btn-post')?.addEventListener('click', () => {
      const body = (root.querySelector('#comment-body') as HTMLTextAreaElement | null)?.value?.trim() || '';
      if (!body) return;
      const rating = Number((root.querySelector('#comment-rating') as HTMLSelectElement | null)?.value || 5);
      const spoiler = Boolean((root.querySelector('#comment-spoiler') as HTMLInputElement | null)?.checked);
      emitComponentEvent(this, 'sbc-community-action', {
        action: 'post',
        itemId: this.#itemId,
        body,
        rating,
        spoiler,
      });
    });

    root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((btn: HTMLElement) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-reveal') || '';
        this.#revealed.add(id);
        emitComponentEvent(this, 'sbc-community-action', { action: 'reveal-spoiler', commentId: id });
        this.render();
      });
    });
  }
}
