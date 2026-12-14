import { resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';

const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class SbcButton extends BaseElement {
  static get observedAttributes() {
    return ['label', 'variant', 'disabled'];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const label = this.getAttribute('label') || this.textContent || 'Action';
    const variant = this.getAttribute('variant') || 'primary';
    const disabled = this.hasAttribute('disabled');

    root.innerHTML = `
      <style>
        button {
          font: 600 0.92rem/1.2 system-ui, -apple-system, sans-serif;
          padding: 0.6rem 1.05rem;
          border-radius: 6px;
          cursor: pointer;
          border: 2px solid transparent;
          background: ${variant === 'secondary' ? 'var(--sbc-surface-2, #1e293b)' : 'var(--sbc-accent, #2563eb)'};
          color: var(--sbc-text, #f8fafc);
          transition: transform 0.1s ease, border-color 0.1s ease;
        }
        button:focus-visible, button:hover {
          outline: none;
          border-color: var(--sbc-focus-ring, #38bdf8);
          transform: scale(1.02);
        }
        button:disabled { opacity: 0.45; cursor: not-allowed; }
      </style>
      <button type="button" ${disabled ? 'disabled' : ''}>${escapeHtml(label)}</button>
    `;
    root.querySelector('button')?.addEventListener('click', () => {
      this.dispatchEvent(
        new CustomEvent('sbc-activate', {
          bubbles: true,
          composed: true,
          detail: { label, variant },
        }),
      );
    });
  }
}

export class SbcModal extends BaseElement {
  static get observedAttributes() {
    return ['open', 'heading', 'body', 'confirm-label', 'cancel-label'];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const open = this.hasAttribute('open');
    if (!open) {
      root.innerHTML = '';
      return;
    }

    const heading = this.getAttribute('heading') || 'Confirm Action';
    const body = this.getAttribute('body') || '';
    const confirmLabel = this.getAttribute('confirm-label') || 'Confirm';
    const cancelLabel = this.getAttribute('cancel-label') || 'Cancel';

    root.innerHTML = `
      <style>
        .backdrop {
          position: fixed; inset: 0; background: rgba(2, 6, 23, 0.78);
          display: flex; align-items: center; justify-content: center; z-index: 999;
        }
        .dialog {
          background: var(--sbc-surface, #111827); border: 1px solid #334155;
          border-radius: 10px; max-width: 440px; width: 92%; padding: 1.25rem;
          color: var(--sbc-text, #f8fafc); font-family: system-ui, sans-serif;
        }
        h3 { margin: 0 0 0.5rem; font-size: 1.1rem; }
        p { margin: 0 0 1rem; color: #cbd5e1; font-size: 0.92rem; }
        .actions { display: flex; gap: 0.65rem; justify-content: flex-end; }
        button {
          padding: 0.5rem 0.9rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600;
        }
        button.confirm { background: #2563eb; border-color: #3b82f6; }
      </style>
      <div class="backdrop" role="dialog" aria-modal="true">
        <div class="dialog">
          <h3>${escapeHtml(heading)}</h3>
          <p>${escapeHtml(body)}</p>
          <div class="actions">
            <button type="button" data-action="cancel">${escapeHtml(cancelLabel)}</button>
            <button type="button" class="confirm" data-action="confirm">${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-modal-action', {
            bubbles: true,
            composed: true,
            detail: { action: btn.getAttribute('data-action') },
          }),
        );
      });
    });
  }
}

export class SbcSideNav extends BaseElement {
  set items(list) {
    this._items = Array.isArray(list) ? list : [];
    this.render();
  }

  set activePath(path) {
    this._activePath = path || '/';
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const items = this._items || [
      { path: '/', label: 'Home' },
      { path: '/browse', label: 'Browse' },
      { path: '/search', label: 'Search' },
      { path: '/watchlist', label: 'Watchlist' },
      { path: '/settings', label: 'Settings' },
    ];
    const active = this._activePath || '/';

    root.innerHTML = `
      <style>
        nav {
          display: flex; flex-direction: column; gap: 0.35rem;
          background: var(--sbc-surface, #0f172a); padding: 0.75rem;
          border-right: 1px solid #1e293b; min-width: 170px;
          font-family: system-ui, sans-serif;
        }
        button {
          text-align: left; padding: 0.6rem 0.75rem; border-radius: 6px;
          background: transparent; color: #cbd5e1; border: 2px solid transparent;
          cursor: pointer; font-weight: 500;
        }
        button.active { background: #1e293b; color: #f8fafc; font-weight: 700; }
        button:focus-visible, button:hover { border-color: #38bdf8; outline: none; color: #fff; }
      </style>
      <nav aria-label="Primary Navigation">
        ${items
          .map(
            (item) =>
              `<button type="button" class="${item.path === active ? 'active' : ''}" data-path="${escapeHtml(item.path)}">${escapeHtml(item.label)}</button>`,
          )
          .join('')}
      </nav>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-navigate', {
            bubbles: true,
            composed: true,
            detail: { path: btn.getAttribute('data-path') },
          }),
        );
      });
    });
  }
}

export class SbcVirtualKeyboard extends BaseElement {
  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');
    root.innerHTML = `
      <style>
        .grid {
          display: grid; grid-template-columns: repeat(9, minmax(30px, 1fr));
          gap: 4px; max-width: 420px; font-family: system-ui, sans-serif;
        }
        button {
          padding: 0.45rem; border-radius: 4px; border: 1px solid #334155;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600;
        }
        button:focus-visible, button:hover { border-color: #38bdf8; outline: none; }
        .wide { grid-column: span 3; background: #0f172a; }
      </style>
      <div class="grid">
        ${keys.map((k) => `<button type="button" data-key="${k}">${k}</button>`).join('')}
        <button type="button" class="wide" data-key="SPACE">Space</button>
        <button type="button" class="wide" data-key="BACKSPACE">Delete</button>
        <button type="button" class="wide" data-key="CLEAR">Clear</button>
      </div>
    `;
    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-key-press', {
            bubbles: true,
            composed: true,
            detail: { key: btn.getAttribute('data-key') },
          }),
        );
      });
    });
  }
}

export class SbcNotificationCenter extends BaseElement {
  set notifications(list) {
    this._list = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const list = this._list || [];
    root.innerHTML = `
      <style>
        .stack { display: flex; flex-direction: column; gap: 0.4rem; font-family: system-ui, sans-serif; }
        .toast {
          background: #1e293b; border-left: 4px solid #38bdf8; color: #f8fafc;
          padding: 0.55rem 0.75rem; border-radius: 6px; font-size: 0.85rem;
          display: flex; justify-content: space-between; align-items: center;
        }
        button { background: transparent; border: none; color: #94a3b8; cursor: pointer; }
      </style>
      <div class="stack" role="status" aria-live="polite">
        ${list
          .map(
            (n) =>
              `<div class="toast"><span>${escapeHtml(n.message)}</span><button type="button" data-id="${escapeHtml(n.id)}">Dismiss</button></div>`,
          )
          .join('')}
      </div>
    `;
    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-dismiss-notification', {
            bubbles: true,
            composed: true,
            detail: { id: btn.getAttribute('data-id') },
          }),
        );
      });
    });
  }
}

export class SbcAppVersion extends BaseElement {
  connectedCallback() {
    this.loadManifest();
  }

  async loadManifest() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const manifestUrl = resolveStaticAssetUrl('/version.json');
    let label = 'Build provenance pending';
    try {
      const res = await fetch(manifestUrl);
      if (res.ok) {
        const m = await res.json();
        label = `${m.releaseId || 'dev'} · ${String(m.commitSha || '').slice(0, 8)} (${m.ref || 'local'})`;
      }
    } catch {
      label = 'Local development build';
    }
    root.innerHTML = `
      <style>
        span { font: 500 0.78rem/1.3 ui-monospace, monospace; color: #94a3b8; }
      </style>
      <span>${escapeHtml(label)}</span>
    `;
  }
}
