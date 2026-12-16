import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { formatTimecode } from '@openwebclient/ui-player/template';

/** Scheduled live broadcast window defined by ISO-8601 start and optional end timestamps. */
export interface LiveEventInfo {
  id: string;
  title: string;
  startsAtIso: string;
  endsAtIso?: string;
  description?: string;
}

export function computeLiveEventStatus(
  eventInfo: LiveEventInfo | null | undefined,
  nowMs = Date.now(),
): { phase: 'upcoming' | 'live' | 'ended'; remainingSec: number } {
  if (!eventInfo?.startsAtIso) return { phase: 'live', remainingSec: 0 };
  const startMs = Date.parse(eventInfo.startsAtIso);
  const endMs = eventInfo.endsAtIso ? Date.parse(eventInfo.endsAtIso) : Infinity;
  if (Number.isFinite(endMs) && nowMs >= endMs) {
    return { phase: 'ended', remainingSec: 0 };
  }
  if (Number.isFinite(startMs) && nowMs < startMs) {
    return { phase: 'upcoming', remainingSec: Math.ceil((startMs - nowMs) / 1000) };
  }
  return { phase: 'live', remainingSec: 0 };
}

export class SbcLiveCountdown extends BaseElement {
  private _eventInfo: LiveEventInfo | null = null;
  private _nowMs: number | null = null;
  private _emittedPhase: string | null = null;

  set eventInfo(val: LiveEventInfo | null | undefined) {
    this._eventInfo = val || null;
    this._emittedPhase = null;
    this.render();
  }

  set currentTimeMs(ms: number | null | undefined) {
    this._nowMs = typeof ms === 'number' ? ms : null;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const ev = this._eventInfo;
    if (!ev) {
      root.innerHTML = '';
      return;
    }

    const status = computeLiveEventStatus(ev, this._nowMs ?? Date.now());
    if (status.phase === 'live' && this._emittedPhase !== 'live') {
      this._emittedPhase = 'live';
      emitComponentEvent(this, 'sbc-live-ready', { event: ev });
    } else if (status.phase === 'ended' && this._emittedPhase !== 'ended') {
      this._emittedPhase = 'ended';
      emitComponentEvent(this, 'sbc-live-ended', { event: ev });
    }

    const badge =
      status.phase === 'upcoming'
        ? `STARTS IN ${formatTimecode(status.remainingSec)}`
        : status.phase === 'live'
          ? 'BROADCAST LIVE NOW'
          : 'BROADCAST ENDED';

    root.innerHTML = `
      <style>
        .box { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 1.4rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.7rem; max-width: 560px; }
        .badge { display: inline-block; width: fit-content; padding: 0.25rem 0.6rem; border-radius: 999px; font: 700 0.78rem ui-monospace, monospace; background: ${status.phase === 'live' ? '#dc2626' : '#1e3a8a'}; color: #fff; }
        .meta { color: #94a3b8; font-size: 0.85rem; }
        .actions { display: flex; gap: 0.55rem; }
        button { padding: 0.48rem 0.85rem; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600; }
        button.primary { background: #2563eb; border-color: #3b82f6; }
      </style>
      <section class="box" role="status">
        <span class="badge">${escapeHtml(badge)}</span>
        <h3 style="margin:0;">${escapeHtml(ev.title)}</h3>
        ${ev.description ? `<p class="meta" style="margin:0;">${escapeHtml(ev.description)}</p>` : ''}
        <div class="actions">
          ${status.phase === 'live' ? '<button type="button" class="primary" data-action="tune">Watch Live</button>' : ''}
          <button type="button" data-action="back">Back to Guide</button>
        </div>
      </section>
    `;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-live-countdown-action', {
          action: btn.getAttribute('data-action'),
          event: ev,
        });
      });
    });
  }
}
