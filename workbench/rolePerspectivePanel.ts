import {
  ROLE_PERSPECTIVES,
  type RolePerspectiveEntry,
  type RolePerspectiveId,
  type RolePerspectiveMetric,
} from './rolePerspectiveData.ts';

export {
  ROLE_PERSPECTIVES,
  type RolePerspectiveEntry,
  type RolePerspectiveId,
  type RolePerspectiveMetric,
};

/** Minimal button contract used by `mountRolePerspectiveSwitcher` for browser and Node tests. */
export interface RolePanelButtonLike {
  getAttribute(name: string): string | null;
  addEventListener(type: string, listener: () => void): void;
}

/** Minimal host container contract accepted by `mountRolePerspectiveSwitcher`. */
export interface RolePanelContainerLike {
  innerHTML: string;
  querySelectorAll(selector: string): Iterable<RolePanelButtonLike>;
}

/** Optional lifecycle hooks accepted by `mountRolePerspectiveSwitcher`. */
export interface RolePerspectiveSwitcherOptions {
  readonly initialRole?: RolePerspectiveId;
  readonly onSelectRole?: (roleId: RolePerspectiveId) => void;
}

/** Imperative controller returned by `mountRolePerspectiveSwitcher`. */
export interface RolePerspectiveController {
  getActiveRole(): RolePerspectiveId;
  selectRole(roleId: RolePerspectiveId): boolean;
}

const VALID_ROLE_IDS: ReadonlySet<string> = new Set(ROLE_PERSPECTIVES.map((entry) => entry.id));

function isRolePerspectiveId(value: string | null): value is RolePerspectiveId {
  return value !== null && VALID_ROLE_IDS.has(value);
}

function renderEntryHtml(entry: RolePerspectiveEntry): string {
  const metricsHtml = entry.metrics
    .map((item) => `<div class="role-metric"><b>${item.label}</b><span>${item.value}</span></div>`)
    .join('');
  const listHtml = entry.highlights.map((h) => `<li>${h}</li>`).join('');

  return `<h3 class="role-title">${entry.headline}</h3><p class="role-summary">${entry.summary}</p><div class="role-metrics">${metricsHtml}</div><ul class="role-list">${listHtml}</ul>`;
}

/** Mounts the calm single-panel 6-Role Perspective Deep Dive Switcher inside Workbench Overview. */
export function mountRolePerspectiveSwitcher(
  rootEl: RolePanelContainerLike | null,
  options: RolePerspectiveSwitcherOptions = {},
): RolePerspectiveController {
  let activeId: RolePerspectiveId = options.initialRole ?? 'designer';

  const draw = (): void => {
    if (!rootEl) return;

    const active = ROLE_PERSPECTIVES.find((r) => r.id === activeId) ?? ROLE_PERSPECTIVES[0];
    if (!active) return;

    const tabs = ROLE_PERSPECTIVES.map(
      (r) =>
        `<button type="button" role="tab" class="filter-pill${r.id === active.id ? ' active' : ''}" aria-selected="${r.id === active.id ? 'true' : 'false'}" data-role-tab="${r.id}">${r.label}</button>`,
    ).join('');

    rootEl.innerHTML = `<div class="role-head"><div><span class="role-eyebrow">6-Role Stakeholder Deep Dive</span><h2>Evaluate OpenClient By Role</h2></div><div class="filter-row" role="tablist" aria-label="Role perspective switcher">${tabs}</div></div><div class="role-body" role="tabpanel">${renderEntryHtml(active)}</div>`;

    for (const btn of rootEl.querySelectorAll('button[data-role-tab]')) {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-role-tab');
        if (isRolePerspectiveId(next) && next !== activeId) {
          activeId = next;
          draw();
          options.onSelectRole?.(next);
        }
      });
    }
  };

  draw();

  return {
    getActiveRole: () => activeId,
    selectRole: (roleId) => {
      if (!isRolePerspectiveId(roleId) || roleId === activeId) return false;

      activeId = roleId;
      draw();
      options.onSelectRole?.(roleId);
      return true;
    },
  };
}
