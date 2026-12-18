import { BaseElement, emitComponentEvent, ensureShadowRoot } from '../domUtils.ts';
import { SBC_INTERACTIVE_CSS } from '../tokens.ts';

const KEYBOARD_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');

export class SbcVirtualKeyboard extends BaseElement {
  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.grid{display:grid;grid-template-columns:repeat(9,minmax(30px,1fr));gap:4px;max-width:420px;font-family:var(--sbc-font-sans,system-ui,sans-serif)}
button{padding:.45rem;border-radius:6px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-weight:600}
button:hover{background:var(--sbc-surface-elevated);border-color:var(--sbc-border-hover, rgba(255,255,255,.28))}
.wide{grid-column:span 3;background:var(--sbc-surface)}
</style><div class="grid">${KEYBOARD_CHARS.map((k) => `<button type="button" data-key="${k}">${k}</button>`).join('')}<button type="button" class="wide" data-key="SPACE">Space</button><button type="button" class="wide" data-key="BACKSPACE">Delete</button><button type="button" class="wide" data-key="CLEAR">Clear</button></div>`;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-key-press', { key: btn.getAttribute('data-key') });
      });
    });
  }
}
