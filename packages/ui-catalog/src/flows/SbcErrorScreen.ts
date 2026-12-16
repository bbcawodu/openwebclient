import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

/** Structured error code, category, user message, and retry flag rendered by `SbcErrorScreen`. */
export interface ErrorScreenInfo {
  code?: string;
  category?: string;
  message?: string;
  retryable?: boolean;
}

export class SbcErrorScreen extends BaseElement {
  private _error: ErrorScreenInfo | null = null;

  set errorInfo(val: ErrorScreenInfo | null | undefined) {
    this._error = val || null;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const err: ErrorScreenInfo = this._error || {
      code: 'ERR_GENERIC',
      category: 'unknown',
      message: 'Something went wrong while loading this view.',
      retryable: true,
    };

    root.innerHTML = `
      <style>
        .box {
          background: #0f172a; border: 1px solid #ef4444; border-radius: 10px;
          padding: 1.5rem; max-width: 520px; color: #f8fafc; font-family: system-ui, sans-serif;
          display: grid; gap: 0.65rem;
        }
        .code { font: 700 0.78rem ui-monospace, monospace; color: #fca5a5; }
        .actions { display: flex; gap: 0.6rem; margin-top: 0.5rem; }
        button {
          padding: 0.5rem 0.9rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; font-weight: 600; cursor: pointer;
        }
        button.primary { background: #2563eb; border-color: #3b82f6; }
      </style>
      <div class="box" role="alert">
        <div class="code">${escapeHtml(err.category?.toUpperCase())} · ${escapeHtml(err.code)}</div>
        <strong>${escapeHtml(err.message)}</strong>
        <div class="actions">
          ${err.retryable ? '<button type="button" class="primary" data-recovery="retry">Retry</button>' : ''}
          ${err.category === 'auth' ? '<button type="button" class="primary" data-recovery="reauth">Sign In Again</button>' : ''}
          <button type="button" data-recovery="home">Back to Home</button>
        </div>
      </div>
    `;

    root.querySelectorAll('button[data-recovery]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-error-recovery', {
          action: btn.getAttribute('data-recovery'),
          error: err,
        });
      });
    });
  }
}
