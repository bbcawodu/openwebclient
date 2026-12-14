import { resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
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
    try {
      const res = await fetch(manifestUrl);
      if (res.ok) {
        const m = (await res.json()) as VersionManifest;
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
