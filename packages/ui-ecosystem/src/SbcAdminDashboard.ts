import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

export class SbcAdminDashboard extends BaseElement {
  private _info: Record<string, unknown> | null = null;

  set serverInfo(val: Record<string, unknown> | null | undefined) {
    this._info = val || null;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = `
      <style>
        .box { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.65rem; }
        button { width: fit-content; padding: 0.45rem 0.8rem; border-radius: 6px; border: 1px solid #3b82f6; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
        pre { margin: 0; background: #020617; padding: 0.7rem; border-radius: 6px; color: #7dd3fc; font-size: 0.78rem; }
      </style>
      <div class="box">
        <strong>Server Dashboard (Admin)</strong>
        <button type="button" data-action="refresh-library">Scan All Media Libraries</button>
        <pre>${escapeHtml(JSON.stringify(this._info || { status: 'ready' }, null, 2))}</pre>
      </div>
    `;

    root.querySelector('button[data-action="refresh-library"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-admin-action', { action: 'refresh-library' });
    });
  }
}
