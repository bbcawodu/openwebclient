import type { ProfileRecord } from '../../backend/types.ts';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';

const DEFAULT_PROFILES: ReadonlyArray<ProfileRecord> = Object.freeze([
  { id: 'p-1', name: 'Primary', maturity: 'All Ages + Mature' },
  { id: 'p-2', name: 'Kids', maturity: 'PG Only' },
]);

export class SbcProfileSwitcher extends BaseElement {
  private _profiles: ReadonlyArray<ProfileRecord> | null = null;

  set profiles(list: ReadonlyArray<ProfileRecord> | null | undefined) {
    this._profiles = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const profiles = this._profiles || DEFAULT_PROFILES;

    root.innerHTML = `
      <style>
        .grid { display: flex; gap: 0.75rem; flex-wrap: wrap; font-family: system-ui, sans-serif; }
        button {
          background: #0f172a; border: 2px solid #334155; border-radius: 10px;
          padding: 0.9rem 1.1rem; color: #f8fafc; cursor: pointer; min-width: 140px; text-align: left;
        }
        button:focus-visible, button:hover { border-color: #38bdf8; outline: none; }
        .name { font-weight: 700; margin-bottom: 0.25rem; }
        .sub { font-size: 0.78rem; color: #94a3b8; }
      </style>
      <div class="grid">
        ${profiles
          .map(
            (p) => `
              <button type="button" data-id="${escapeHtml(p.id)}">
                <div class="name">${escapeHtml(p.name)}</div>
                <div class="sub">${escapeHtml(p.maturity || 'Standard')}</div>
              </button>
            `,
          )
          .join('')}
      </div>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-profile-select', {
          profileId: btn.getAttribute('data-id'),
        });
      });
    });
  }
}
