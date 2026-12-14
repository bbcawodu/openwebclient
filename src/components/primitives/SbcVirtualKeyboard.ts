import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
} from '../domUtils.ts';

const KEYBOARD_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');

export class SbcVirtualKeyboard extends BaseElement {
  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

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
        ${KEYBOARD_CHARS.map((k) => `<button type="button" data-key="${k}">${k}</button>`).join('')}
        <button type="button" class="wide" data-key="SPACE">Space</button>
        <button type="button" class="wide" data-key="BACKSPACE">Delete</button>
        <button type="button" class="wide" data-key="CLEAR">Clear</button>
      </div>
    `;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-key-press', {
          key: btn.getAttribute('data-key'),
        });
      });
    });
  }
}
