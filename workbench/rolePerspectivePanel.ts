/** Single metric key/value pair shown inside a role perspective card. */
export interface RolePerspectiveMetric {
  readonly label: string;
  readonly value: string;
}

/** Single role-perspective deep dive entry rendered in the Workbench Overview panel. */
export interface RolePerspectiveEntry {
  readonly id: 'designer' | 'staff' | 'em-pm' | 'cto';
  readonly label: string;
  readonly headline: string;
  readonly summary: string;
  readonly metrics: ReadonlyArray<RolePerspectiveMetric>;
  readonly highlights: ReadonlyArray<string>;
}

const m = (label: string, value: string): RolePerspectiveMetric => Object.freeze({ label, value });

/** Multi-perspective evaluation entries for Designers, Staff Engineers, EM/PMs, and CTOs. */
export const ROLE_PERSPECTIVES: ReadonlyArray<RolePerspectiveEntry> = Object.freeze([
  Object.freeze({
    id: 'designer',
    label: 'Product Designer',
    headline: 'One Cinema Token System & Live 0→1 Breakpoint Verification',
    summary: 'Inspect every nav chrome (top-bar, bottom-bar, drawer, 64px TV rail) and short-height hero clamp live via Inspect Layout without waiting for QA builds.',
    metrics: Object.freeze([
      m('Surface Tokens', '5 presets · --sbc-* CSS vars'),
      m('Motion & Accessibility', 'Reduced-motion & forced-colors safe'),
      m('Box Containment', '11-step 320px–1920px leak audit'),
    ]),
    highlights: Object.freeze([
      'Gated ambient video previews automatically disable on prefers-reduced-motion, Save-Data, and low-RAM TVs.',
      'Real DeviceContext preset chips + numeric W×H + Rotate verify exact touch (44px) and 10ft D-pad (48px) hit targets.',
    ]),
  }),
  Object.freeze({
    id: 'staff',
    label: 'Staff Engineer',
    headline: 'Zero-Framework Strict TypeScript Across 14 Granular Packages',
    summary: 'Pure Web Components with deterministic BaseElement teardown, zero React/Vue runtime lock-in, and DI MediaBackendContract isolation.',
    metrics: Object.freeze([
      m('Core + Platform Gzip', '48.4 KB (budget <= 55 KB)'),
      m('10k-Item TV Recycler', '<= 14 mounted DOM nodes'),
      m('Decoder Teardown', '0 leaked ObjectURLs / <video> decoders'),
    ]),
    highlights: Object.freeze([
      'Every UI component is SSR-safe, Shadow-DOM encapsulated, and strictly typed with zero any/ts-ignore hatches.',
      'Server-Driven UI (<sbc-sdui-page>), Multi-CDN ABR, and RFC-005 Display Matrix compose via clean semver workspaces.',
    ]),
  }),
  Object.freeze({
    id: 'em-pm',
    label: 'EM / PM',
    headline: 'Ship Once Across 14 Targets with Zero Re-Platform Churn',
    summary: 'Eliminate duplicated Web, Smart TV, and Console feature backlogs and ship layout changes instantaneously via SDUI + feature kill-switches.',
    metrics: Object.freeze([
      m('Multi-OEM Savings', '140–220 eng-hrs/mo avoided'),
      m('TV Certification Risk', 'Automated budget + leak gates in CI'),
      m('Release Cadence', 'Same build boots at / and /previews/pr-*'),
    ]),
    highlights: Object.freeze([
      'Shareable ?layout=&layoutW=&layoutH= URLs turn responsive bug reports into deterministic 1-click repro links.',
      'Live remote kill-switches silence misbehaving UI sections without waiting for 7–14 day TV store reviews.',
    ]),
  }),
  Object.freeze({
    id: 'cto',
    label: 'CTO',
    headline: 'Hard CapEx/OpEx Leverage & Zero Vendor Lock-In',
    summary: 'MIT-licensed browser-standard architecture insulates multi-year client roadmaps from framework rewrites and single-backend lock-in.',
    metrics: Object.freeze([
      m('Annual Eng Leverage', '$250k–$420k/yr (3-platform team)'),
      m('CDN / RAM Savings', 'Zero framework tax + gated previews'),
      m('Governance Floor', 'RFC-001/005 CI gates + OIDC publish'),
    ]),
    highlights: Object.freeze([
      'Swap Jellyfin, commercial OTT, or custom backends through MediaBackendContract with zero UI rewrites.',
      'Strict ES2017 legacy exports keep 2018–2026 Smart TV fleets on one unified release train.',
    ]),
  }),
]);

function renderEntryHtml(entry: RolePerspectiveEntry): string {
  const metricsHtml = entry.metrics
    .map((item) => `<div class="role-metric"><b>${item.label}</b><span>${item.value}</span></div>`)
    .join('');
  const listHtml = entry.highlights.map((h) => `<li>${h}</li>`).join('');

  return `<h3 class="role-title">${entry.headline}</h3><p class="role-summary">${entry.summary}</p><div class="role-metrics">${metricsHtml}</div><ul class="role-list">${listHtml}</ul>`;
}

/** Mounts the calm single-panel Role-Perspective Deep Dive Switcher inside Workbench Overview. */
export function mountRolePerspectiveSwitcher(rootEl: HTMLElement | null): void {
  if (!rootEl) return;
  let activeId: RolePerspectiveEntry['id'] = 'designer';

  const draw = (): void => {
    const active = ROLE_PERSPECTIVES.find((r) => r.id === activeId) ?? ROLE_PERSPECTIVES[0];
    if (!active) return;

    const tabs = ROLE_PERSPECTIVES.map(
      (r) => `<button type="button" role="tab" class="filter-pill${r.id === active.id ? ' active' : ''}" aria-selected="${r.id === active.id ? 'true' : 'false'}" data-role-tab="${r.id}">${r.label}</button>`,
    ).join('');

    rootEl.innerHTML = `<div class="role-head"><div><span class="role-eyebrow">Multi-Perspective Deep Dive</span><h2>Evaluate OpenClient By Role</h2></div><div class="filter-row" role="tablist" aria-label="Role perspective switcher">${tabs}</div></div><div class="role-body" role="tabpanel">${renderEntryHtml(active)}</div>`;

    rootEl.querySelectorAll<HTMLButtonElement>('button[data-role-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset['roleTab'] as RolePerspectiveEntry['id'] | undefined;
        if (next && next !== activeId) { activeId = next; draw(); }
      });
    });
  };

  draw();
}
