import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
  trapModalFocusKeyDown,
} from '../domUtils.ts';
import { SBC_INTERACTIVE_CSS } from '../tokens.ts';

export class SbcModal extends BaseElement {
  private _onKeyDown: ((e: KeyboardEvent) => void) | null = null;
  private _opener: HTMLElement | null = null;

  static get observedAttributes(): string[] {
    return ['open', 'heading', 'body', 'confirm-label', 'cancel-label'];
  }

  connectedCallback(): void {
    this.render();
  }

  override disconnectedCallback(): void {
    this.detachKeyListener();
    this._opener = null;
    super.disconnectedCallback();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  private detachKeyListener(): void {
    if (!this._onKeyDown || typeof document === 'undefined') return;
    document.removeEventListener?.('keydown', this._onKeyDown);
    this._onKeyDown = null;
  }

  private attachKeyListener(): void {
    if (this._onKeyDown || typeof document === 'undefined' || !document.addEventListener) return;
    this._onKeyDown = (e: KeyboardEvent) => {
      if (!this.hasAttribute('open')) return;
      if (e.key === 'Escape') {
        e.preventDefault?.();
        emitComponentEvent(this, 'sbc-modal-action', { action: 'cancel' });
        return;
      }
      trapModalFocusKeyDown(this.shadowRoot, e);
    };
    document.addEventListener('keydown', this._onKeyDown);
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    if (!this.hasAttribute('open')) {
      this.detachKeyListener();
      root.innerHTML = '';
      this._opener?.focus?.();
      this._opener = null;
      return;
    }

    if (!this._opener && typeof document !== 'undefined') {
      this._opener = (document.activeElement as HTMLElement | null) ?? null;
    }
    this.attachKeyListener();
    const heading = this.getAttribute('heading') || 'Confirm Action';
    const body = this.getAttribute('body') || '';
    const confirmLabel = this.getAttribute('confirm-label') || 'Confirm';
    const cancelLabel = this.getAttribute('cancel-label') || 'Cancel';

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
@keyframes mIn{from{opacity:0;transform:translateY(6px) scale(.97)}to{opacity:1;transform:none}}
.backdrop{position:fixed;inset:0;background:rgba(4,5,9,.78);backdrop-filter:blur(12px);display:flex;align-items:center;justify-content:center;z-index:var(--sbc-z-modal,50);padding:1rem;overscroll-behavior:contain}
.dialog{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));border-radius:14px;max-width:440px;width:100%;padding:1.35rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);box-shadow:var(--sbc-specular-top,inset 0 1px 0 rgba(255,255,255,.08)),0 28px 64px rgba(0,0,0,.78);animation:mIn 160ms var(--sbc-ease-spring,ease)}
h3{margin:0 0 .45rem;font:700 1.08rem/1.25 var(--sbc-font-display)}
p{margin:0 0 1.2rem;color:var(--sbc-text-secondary);font-size:.9rem;line-height:1.5}
.actions{display:flex;gap:.6rem;justify-content:flex-end}
button{min-height:40px;padding:.54rem 1.05rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font:600 .86rem/1.2 inherit}
button:hover{background:var(--sbc-surface-elevated);border-color:var(--sbc-border-hover, rgba(255,255,255,.28))}
button.confirm{background:var(--sbc-cta-gradient);color:var(--sbc-on-primary,#fff);border-color:transparent}
button.confirm:hover{background:var(--sbc-primary-hover)}
</style><div class="backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-body"><div class="dialog"><h3 id="modal-title">${escapeHtml(heading)}</h3><p id="modal-body">${escapeHtml(body)}</p><div class="actions"><button type="button" data-action="cancel">${escapeHtml(cancelLabel)}</button><button type="button" class="confirm" data-action="confirm">${escapeHtml(confirmLabel)}</button></div></div></div>`;

    const confirmBtn = root.querySelector('button.confirm') as HTMLElement | null;
    confirmBtn?.focus?.();

    const backdrop = root.querySelector('.backdrop');
    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        emitComponentEvent(this, 'sbc-modal-action', { action: 'cancel' });
      }
    });

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-modal-action', {
          action: btn.getAttribute('data-action'),
        });
      });
    });
  }
}
