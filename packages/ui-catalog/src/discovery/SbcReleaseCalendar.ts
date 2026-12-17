import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** Scheduled simulcast or seasonal episode release slot shown in `SbcReleaseCalendar`. */
export interface ReleaseCalendarEntry {
  id: string;
  day: string;
  timeLabel: string;
  title: string;
  episodeLabel: string;
  isDub?: boolean;
  reminded?: boolean;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const CALENDAR_CSS = `${SBC_INTERACTIVE_CSS}
:host{display:block;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.wrap{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:14px;padding:16px;display:grid;gap:12px}
.days{display:flex;gap:6px;flex-wrap:wrap}
button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:8px;padding:6px 10px;cursor:pointer;font-size:12px;font-weight:700}
button:hover{background:var(--sbc-surface-elevated)}
button.active{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:var(--sbc-surface-deep)}
.badge{font-size:11px;padding:2px 6px;border-radius:999px;background:var(--sbc-surface-alt);color:var(--sbc-accent)}
.muted{color:var(--sbc-text-muted);font-size:12px;font-variant-numeric:tabular-nums}
`;

/** Simulcast & seasonal release calendar component with day tabs and reminders. */
export class SbcReleaseCalendar extends BaseElement {
  #entries: ReleaseCalendarEntry[] = [];
  #activeDay = 'Mon';
  #timezone = 'UTC';

  set entries(value: ReadonlyArray<ReleaseCalendarEntry>) {
    this.#entries = Array.isArray(value) ? [...value] : [];
    this.render();
  }
  get entries(): ReadonlyArray<ReleaseCalendarEntry> { return this.#entries; }

  set activeDay(value: string) { this.#activeDay = value || 'Mon'; this.render(); }
  get activeDay(): string { return this.#activeDay; }

  set timezone(value: string) { this.#timezone = value || 'UTC'; this.render(); }
  get timezone(): string { return this.#timezone; }

  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const dayItems = this.#entries.filter((e) => e.day === this.#activeDay);

    root.innerHTML = `<style>${CALENDAR_CSS}</style>
      <section class="wrap" aria-label="Simulcast Release Calendar">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong>${escapeHtml(tComponent('calendar.title', 'Release Calendar'))}</strong>
          <span class="muted">${escapeHtml(this.#timezone)}</span>
        </div>
        <div class="days">
          ${DAYS.map((d) => `<button type="button" data-day="${d}" class="${this.#activeDay === d ? 'active' : ''}">${d}</button>`).join('')}
        </div>
        ${dayItems.length > 0
          ? dayItems.map((e) => `<div class="row">
              <div><strong>${escapeHtml(e.timeLabel)}</strong> ${escapeHtml(e.title)} <span class="muted">${escapeHtml(e.episodeLabel)}</span> ${e.isDub ? '<span class="badge">DUB</span>' : '<span class="badge">SUB</span>'}</div>
              <div>
                <button type="button" data-select="${escapeHtml(e.id)}">Open</button>
                <button type="button" data-remind="${escapeHtml(e.id)}">${e.reminded ? 'Reminded' : 'Remind Me'}</button>
              </div>
            </div>`).join('')
          : `<div class="muted">No scheduled releases on ${escapeHtml(this.#activeDay)}.</div>`}
      </section>`;

    root.querySelectorAll<HTMLElement>('[data-day]').forEach((b: HTMLElement) => {
      b.addEventListener('click', () => {
        this.#activeDay = b.getAttribute('data-day') || 'Mon';
        this.render();
      });
    });
    root.querySelectorAll<HTMLElement>('[data-select]').forEach((b: HTMLElement) => {
      b.addEventListener('click', () => emitComponentEvent(this, 'sbc-calendar-action', { action: 'open', itemId: b.getAttribute('data-select') }));
    });
    root.querySelectorAll<HTMLElement>('[data-remind]').forEach((b: HTMLElement) => {
      b.addEventListener('click', () => emitComponentEvent(this, 'sbc-calendar-action', { action: 'remind', itemId: b.getAttribute('data-remind') }));
    });
  }
}
