import { resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import { fetchTextWithTimeout } from '@openwebclient/backend-contract/httpErrors';
import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

interface VersionManifest {
  releaseId?: string;
  commitSha?: string;
  ref?: string;
}

export class SbcAppVersion extends BaseElement {
  connectedCallback(): void {
    void this.loadManifest();
  }

  async loadManifest(): Promise<void> {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const manifestUrl = resolveStaticAssetUrl('/version.json');
    let label = 'Build provenance pending';

    const raw = await fetchTextWithTimeout(manifestUrl, { timeoutMs: 5000 });
    if (raw) {
      try {
        const m = JSON.parse(raw) as VersionManifest;
        label = `${m.releaseId || 'dev'} · ${String(m.commitSha || '').slice(0, 8)} (${m.ref || 'local'})`;
      } catch {
        label = 'Local development build';
      }
    } else {
      label = 'Local development build';
    }

    root.innerHTML = `
      <style>
        span {
          font: 600 0.74rem/1.3 var(--sbc-font-mono, ui-monospace, monospace);
          color: var(--sbc-highlight, #00e5ff);
          background: var(--sbc-surface-alt, #241447);
          border: 1px solid var(--sbc-border, rgba(255,212,71,0.28));
          border-radius: var(--sbc-radius-pill, 999px);
          padding: 0.25rem 0.65rem; display: inline-block;
        }
      </style>
      <span>${escapeHtml(label)}</span>
    `;
  }
}
