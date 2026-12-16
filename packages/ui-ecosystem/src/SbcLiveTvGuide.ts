import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

/** Live TV channel descriptor displayed as a row header in `SbcLiveTvGuide`. */
export interface LiveChannelLike {
  id: string;
  title: string;
}

/** Scheduled EPG program entry linked to a live channel by `channelId`. */
export interface LiveProgramLike {
  id: string;
  channelId: string;
  title: string;
}

/** Active or scheduled DVR recording timer displayed in the live TV guide. */
export interface LiveTimerLike {
  id: string;
  name?: string;
  status?: string;
}

export class SbcLiveTvGuide extends BaseElement {
  private _channels: ReadonlyArray<LiveChannelLike> = [];
  private _programs: ReadonlyArray<LiveProgramLike> = [];
  private _timers: ReadonlyArray<LiveTimerLike> = [];
  private _supportsDvr = false;

  set channels(list: ReadonlyArray<LiveChannelLike> | null | undefined) {
    this._channels = Array.isArray(list) ? list : [];
    this.render();
  }

  set programs(list: ReadonlyArray<LiveProgramLike> | null | undefined) {
    this._programs = Array.isArray(list) ? list : [];
    this.render();
  }

  set timers(list: ReadonlyArray<LiveTimerLike> | null | undefined) {
    this._timers = Array.isArray(list) ? list : [];
    this.render();
  }

  set supportsDvr(flag: boolean) {
    this._supportsDvr = Boolean(flag);
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const channels = this._channels || [];
    const programs = this._programs || [];
    const timers = this._timers || [];

    root.innerHTML = `
      <style>
        .wrap { display: grid; gap: 0.75rem; font-family: system-ui, sans-serif; color: #f8fafc; }
        .row { background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 0.75rem; display: grid; gap: 0.5rem; }
        .head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
        .progs { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        .prog { background: #1e293b; border: 1px solid #334155; border-radius: 6px; padding: 0.45rem 0.65rem; font-size: 0.82rem; display: flex; gap: 0.5rem; align-items: center; }
        button { padding: 0.35rem 0.65rem; border-radius: 5px; border: 1px solid #475569; background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600; font-size: 0.8rem; }
        button.tune { background: #dc2626; border-color: #ef4444; }
      </style>
      <div class="wrap">
        ${channels
          .map((ch) => {
            const chProgs = programs.filter((p) => p.channelId === ch.id);
            return `
              <div class="row">
                <div class="head">
                  <strong>${escapeHtml(ch.title)}</strong>
                  <button type="button" class="tune" data-action="tune" data-channel="${escapeHtml(ch.id)}">Tune Live</button>
                </div>
                <div class="progs">
                  ${chProgs
                    .map(
                      (p) => `<div class="prog">
                        <span>${escapeHtml(p.title)}</span>
                        ${this._supportsDvr ? `<button type="button" data-action="record" data-program="${escapeHtml(p.id)}" data-channel="${escapeHtml(ch.id)}" data-name="${escapeHtml(p.title)}">Record</button>` : ''}
                      </div>`,
                    )
                    .join('')}
                </div>
              </div>
            `;
          })
          .join('')}
        ${timers.length > 0 ? `<div class="row"><strong>Scheduled DVR Timers (${timers.length})</strong>${timers.map((t) => `<div class="head"><span>${escapeHtml(t.name)} — ${escapeHtml(t.status || 'Scheduled')}</span><button type="button" data-action="cancel-timer" data-timer="${escapeHtml(t.id)}" data-name="${escapeHtml(t.name)}">Cancel</button></div>`).join('')}</div>` : ''}
      </div>
    `;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-livetv-action', {
          action: btn.getAttribute('data-action'),
          channelId: btn.getAttribute('data-channel'),
          programId: btn.getAttribute('data-program'),
          timerId: btn.getAttribute('data-timer'),
          name: btn.getAttribute('data-name'),
        });
      });
    });
  }
}
