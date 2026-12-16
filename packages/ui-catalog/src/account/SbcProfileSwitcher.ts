import type { ProfileRecord } from '@openwebclient/backend-contract/types';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';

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
        .grid { display: flex; gap: 0.85rem; flex-wrap: wrap; font-family: var(--sbc-font-sans, system-ui, sans-serif); }
        button {
          background: var(--sbc-surface, #170d30); border: 2px solid var(--sbc-border, rgba(255,212,71,0.28));
          border-radius: var(--sbc-radius-md, 14px); padding: 1rem 1.25rem; color: var(--sbc-text, #fff9ec);
          cursor: pointer; min-width: 155px; text-align: start;
          transition: transform var(--sbc-duration-fast, 140ms) var(--sbc-ease-spring, ease),
            border-color var(--sbc-duration-fast, 140ms) ease, box-shadow var(--sbc-duration-fast, 140ms) ease;
        }
        button:focus-visible, button:hover {
          border-color: var(--sbc-border-accent, #ffd447); outline: none;
          transform: translateY(-4px) scale(1.02); box-shadow: var(--sbc-card-hover-shadow, 0 16px 32px rgba(255,42,133,0.28));
        }
        .name { font-weight: 800; margin-bottom: 0.25rem; color: var(--sbc-primary, #ffd447); }
        .sub { font-size: 0.78rem; color: var(--sbc-text-muted, #c5a8e6); }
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
