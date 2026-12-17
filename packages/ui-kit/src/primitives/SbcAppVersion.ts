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
    if (this.isConnected === false) return;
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

    root.innerHTML = `<style>span{font:600 .74rem/1.3 var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;color:var(--sbc-text-secondary,#cbd2dc);background:var(--sbc-surface-alt,#1b1e28);border:1px solid var(--sbc-border,rgba(255,255,255,.1));border-radius:999px;padding:.25rem .65rem;display:inline-block}</style><span>${escapeHtml(label)}</span>`;
  }
}
