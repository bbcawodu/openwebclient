import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** Structured error code, category, user message, and retry flag rendered by `SbcErrorScreen`. */
export interface ErrorScreenInfo {
  code?: string;
  category?: string;
  message?: string;
  retryable?: boolean;
}

export class SbcErrorScreen extends BaseElement {
  private _error: ErrorScreenInfo | null = null;

  set errorInfo(val: ErrorScreenInfo | null | undefined) { this._error = val || null; this.render(); }
  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const err: ErrorScreenInfo = this._error || { code: 'ERR_GENERIC', category: 'unknown', message: 'Something went wrong while loading this view.', retryable: true };

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.box{background:var(--sbc-surface);border:1px solid var(--sbc-danger,#e50914);border-radius:12px;padding:1.5rem;max-width:520px;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.65rem}
.code{font:700 .78rem var(--sbc-font-mono,monospace);color:var(--sbc-accent-soft,#fda4af)}
.actions{display:flex;gap:.6rem;margin-top:.5rem;flex-wrap:wrap}
button{padding:.5rem .9rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);font-weight:700;cursor:pointer}
button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
</style><div class="box" role="alert"><div class="code">${escapeHtml(err.category?.toUpperCase())} · ${escapeHtml(err.code)}</div><strong>${escapeHtml(err.message)}</strong><div class="actions">${err.retryable ? '<button type="button" class="primary" data-recovery="retry">Retry</button>' : ''}${err.category === 'auth' ? '<button type="button" class="primary" data-recovery="reauth">Sign In Again</button>' : ''}<button type="button" data-recovery="home">Back to Home</button></div></div>`;

    root.querySelectorAll('button[data-recovery]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-error-recovery', { action: btn.getAttribute('data-recovery'), error: err });
      });
    });
  }
}
