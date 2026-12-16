import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import type { ComplianceGateKind } from '@openwebclient/core/complianceGate';

/** Configuration controlling compliance gate mode (`tos`, `force-update`, or `session-expired`). */
export interface ComplianceGateConfig {
  kind: Exclude<ComplianceGateKind, 'onboarding'>;
  title?: string;
  body?: string;
  version?: string;
  minVersion?: string;
  updateUrl?: string;
  tosVersion?: string;
}

const DEFAULT_COPY: Readonly<Record<ComplianceGateConfig['kind'], { title: string; body: string; primary: string; secondary: string }>> = {
  tos: {
    title: 'Updated Terms of Service',
    body: 'Please review and accept our updated Terms of Service and Privacy Policy to continue streaming.',
    primary: 'Accept & Continue',
    secondary: 'Sign Out',
  },
  'force-update': {
    title: 'App Update Required',
    body: 'This version of OpenClient is no longer supported. Please update from your device store to continue.',
    primary: 'Open Store / Update',
    secondary: 'Exit App',
  },
  'session-expired': {
    title: 'Session Expired',
    body: 'For your security, your session has expired. Sign back in to resume watching where you left off.',
    primary: 'Sign In Again',
    secondary: 'Switch Account',
  },
};

export class SbcComplianceGate extends BaseElement {
  private _config: ComplianceGateConfig = { kind: 'tos' };

  set config(value: ComplianceGateConfig | null | undefined) {
    this._config = value && value.kind ? value : { kind: 'tos' };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const cfg = this._config;
    const defaults = DEFAULT_COPY[cfg.kind] ?? DEFAULT_COPY.tos;
    const title = cfg.title || defaults.title;
    const body = cfg.body || defaults.body;

    const meta =
      cfg.kind === 'force-update' && (cfg.version || cfg.minVersion)
        ? `Installed: ${cfg.version || 'unknown'} · Minimum Required: ${cfg.minVersion || 'latest'}`
        : cfg.kind === 'tos' && cfg.tosVersion
          ? `Policy Version: ${cfg.tosVersion}`
          : '';

    root.innerHTML = `
      <style>
        .gate {
          background: #0f172a; border: 1px solid #334155; border-radius: 12px;
          padding: 1.5rem; max-width: 520px; color: #f8fafc; font-family: system-ui, sans-serif;
          display: grid; gap: 0.75rem;
        }
        h2 { margin: 0; font-size: 1.25rem; }
        p { margin: 0; color: #cbd5e1; line-height: 1.45; }
        .meta { font-size: 0.8rem; color: #94a3b8; font-family: ui-monospace, monospace; }
        .actions { display: flex; gap: 0.65rem; flex-wrap: wrap; margin-top: 0.25rem; }
        button {
          padding: 0.55rem 1rem; border-radius: 6px; border: none;
          font-weight: 600; cursor: pointer;
        }
        .primary { background: #2563eb; color: #fff; }
        .secondary { background: #1e293b; color: #e2e8f0; border: 1px solid #475569; }
      </style>
      <section class="gate" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(body)}</p>
        ${meta ? `<div class="meta">${escapeHtml(meta)}</div>` : ''}
        <div class="actions">
          <button type="button" class="primary" data-action="primary">${escapeHtml(defaults.primary)}</button>
          <button type="button" class="secondary" data-action="secondary">${escapeHtml(defaults.secondary)}</button>
        </div>
      </section>
    `;

    root.querySelector('button[data-action="primary"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-compliance-action', {
        kind: cfg.kind,
        action: cfg.kind === 'tos' ? 'accept-tos' : cfg.kind === 'force-update' ? 'open-update' : 'reauthenticate',
        tosVersion: cfg.tosVersion,
        updateUrl: cfg.updateUrl,
      });
    });

    root.querySelector('button[data-action="secondary"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-compliance-action', {
        kind: cfg.kind,
        action: cfg.kind === 'force-update' ? 'exit-app' : 'sign-out',
      });
    });
  }
}
