import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** User-created named playlist referencing ordered catalog item IDs. */
export interface CustomMediaList {
  id: string;
  name: string;
  itemIds: ReadonlyArray<string>;
}

const LISTS_CSS = `${SBC_INTERACTIVE_CSS}
:host{display:block;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.card{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:14px;padding:16px;display:grid;gap:12px}
.row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:var(--sbc-surface-deep)}
.create{display:flex;gap:8px}
input{flex:1;background:var(--sbc-surface-deep);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:8px;padding:7px 10px}
button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:8px;padding:7px 10px;cursor:pointer;font-size:12px;font-weight:700}
button:hover{background:var(--sbc-surface-elevated)}
button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
.muted{color:var(--sbc-text-muted);font-size:12px;font-variant-numeric:tabular-nums}
`;

/** User-named custom media lists component (create, open, rename, delete). */
export class SbcCustomLists extends BaseElement {
  #lists: CustomMediaList[] = [];

  set lists(value: ReadonlyArray<CustomMediaList>) {
    this.#lists = Array.isArray(value) ? [...value] : [];
    this.render();
  }
  get lists(): ReadonlyArray<CustomMediaList> { return this.#lists; }

  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    root.innerHTML = `<style>${LISTS_CSS}</style>
      <section class="card" aria-label="Custom Media Lists">
        <strong>${escapeHtml(tComponent('lists.title', 'My Custom Lists'))}</strong>
        <div class="create">
          <input id="new-list-name" placeholder="New list name (e.g. Weekend Sci-Fi)" />
          <button id="btn-create" class="primary" type="button">Create List</button>
        </div>
        ${this.#lists.length > 0
          ? this.#lists.map((l) => `<div class="row">
              <div><strong>${escapeHtml(l.name)}</strong> <span class="muted">${l.itemIds.length} items</span></div>
              <div>
                <button type="button" data-open="${escapeHtml(l.id)}">Open</button>
                <button type="button" data-delete="${escapeHtml(l.id)}">Delete</button>
              </div>
            </div>`).join('')
          : '<div class="muted">No custom lists yet. Create one above to organize titles.</div>'}
      </section>`;

    root.querySelector('#btn-create')?.addEventListener('click', () => {
      const name = (root.querySelector('#new-list-name') as HTMLInputElement | null)?.value?.trim() || '';
      if (!name) return;
      emitComponentEvent(this, 'sbc-custom-list-action', { action: 'create', name });
    });
    root.querySelectorAll<HTMLElement>('[data-open]').forEach((b: HTMLElement) => {
      b.addEventListener('click', () => emitComponentEvent(this, 'sbc-custom-list-action', { action: 'open', listId: b.getAttribute('data-open') }));
    });
    root.querySelectorAll<HTMLElement>('[data-delete]').forEach((b: HTMLElement) => {
      b.addEventListener('click', () => emitComponentEvent(this, 'sbc-custom-list-action', { action: 'delete', listId: b.getAttribute('data-delete') }));
    });
  }
}
