import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

/** Single ALLOW/DENY enforcement trace record displayed by SbcAuditTracePanel. */
export interface AuditTraceEntry {
  allowed: boolean;
  statusLabel: string;
  caller: string;
  operation: string;
  enforcementLayer: string;
  evaluatedRule: string;
  plainExplanation: string;
}

/** Zero-framework live boundary enforcement & policy audit trace panel (RFC-001 §10.6 Level 2). */
export class SbcAuditTracePanel extends BaseElement {
  #entries: ReadonlyArray<AuditTraceEntry> = [];

  static get observedAttributes(): string[] {
    return ['heading', 'empty-message'];
  }

  get entries(): ReadonlyArray<AuditTraceEntry> {
    return this.#entries;
  }

  set entries(value: ReadonlyArray<AuditTraceEntry>) {
    this.#entries = Array.isArray(value) ? value : [];
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const heading = this.getAttribute('heading') || 'Live Policy & Boundary Enforcement Trace';
    const emptyMsg =
      this.getAttribute('empty-message') ||
      'Trigger any action or cross-boundary probe above to inspect exact ALLOW / DENY verdicts.';

    const rowsHtml =
      this.#entries.length === 0
        ? `<div class="empty">${escapeHtml(emptyMsg)}</div>`
        : this.#entries
            .slice(0, 8)
            .map(
              (e) => `<div class="row ${e.allowed ? 'allow' : 'deny'}">
                <div class="row-head">
                  <span class="pill ${e.allowed ? 'ok' : 'err'}">${e.allowed ? '✓' : '✕'} ${escapeHtml(e.statusLabel)}</span>
                  <strong>${escapeHtml(e.caller)}</strong> → <code>${escapeHtml(e.operation)}</code>
                </div>
                <div class="meta"><strong>Layer:</strong> ${escapeHtml(e.enforcementLayer)} · <strong>Rule:</strong> <code>${escapeHtml(e.evaluatedRule)}</code></div>
                <div class="plain">${escapeHtml(e.plainExplanation)}</div>
              </div>`,
            )
            .join('');

    root.innerHTML = `
      <style>
        .panel {
          background: var(--sbc-surface, #070f19);
          border: 1px solid var(--sbc-border, rgba(148, 184, 218, 0.22));
          border-radius: 11px;
          padding: 0.85rem 1rem;
          color: var(--sbc-text, #eef6ff);
          font: 400 0.82rem/1.45 var(--sbc-font-sans, system-ui, -apple-system, sans-serif);
          display: grid;
          gap: 0.55rem;
        }
        .head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
        .head h3 { margin: 0; font-size: 0.92rem; color: #dbeafe; }
        button {
          padding: 0.3rem 0.65rem; border-radius: 7px; cursor: pointer; font-size: 0.75rem; font-weight: 700;
          border: 1px solid rgba(148, 184, 218, 0.3); background: #13253a; color: #eef6ff;
        }
        .empty { color: #8eb0cf; }
        .row { border-radius: 9px; padding: 0.6rem 0.78rem; display: grid; gap: 0.22rem; }
        .allow { background: rgba(34, 197, 94, 0.09); border-inline-start: 3px solid #22c55e; }
        .deny { background: rgba(239, 68, 68, 0.1); border-inline-start: 3px solid #ef4444; }
        .row-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem; }
        .pill { font: 700 0.7rem ui-monospace, monospace; padding: 0.16rem 0.5rem; border-radius: 999px; }
        .ok { background: rgba(34, 197, 94, 0.18); color: #86efac; }
        .err { background: rgba(239, 68, 68, 0.2); color: #fca5a5; }
        .meta { color: #b6d0e8; font-size: 0.77rem; }
        .plain { color: #dcebf9; font-size: 0.79rem; }
      </style>
      <section class="panel" aria-label="${escapeHtml(heading)}">
        <div class="head">
          <h3>${escapeHtml(heading)}</h3>
          ${this.#entries.length > 0 ? '<button type="button" data-action="clear">Clear Trace</button>' : ''}
        </div>
        ${rowsHtml}
      </section>
    `;

    root.querySelector('button[data-action="clear"]')?.addEventListener('click', () => {
      this.#entries = [];
      emitComponentEvent(this, 'sbc-audit-clear', {});
      this.render();
    });
  }
}
