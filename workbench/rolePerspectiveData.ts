/** Stable identifier for each of the 6 stakeholder evaluation perspectives. */
export type RolePerspectiveId = 'designer' | 'staff' | 'em-pm' | 'cto' | 'founder' | 'researcher';

/** Single metric key/value pair shown inside a role perspective card. */
export interface RolePerspectiveMetric {
  readonly label: string;
  readonly value: string;
}

/** Single role-perspective deep dive entry rendered in the Workbench Overview panel. */
export interface RolePerspectiveEntry {
  readonly id: RolePerspectiveId;
  readonly label: string;
  readonly headline: string;
  readonly summary: string;
  readonly metrics: ReadonlyArray<RolePerspectiveMetric>;
  readonly highlights: ReadonlyArray<string>;
}

const m = (label: string, value: string): RolePerspectiveMetric => Object.freeze({ label, value });

/** Multi-perspective evaluation entries covering all 6 stakeholder roles. */
export const ROLE_PERSPECTIVES: ReadonlyArray<RolePerspectiveEntry> = Object.freeze([
  Object.freeze({
    id: 'designer',
    label: 'Product Designer',
    headline: 'One Cinema Token System & Live 0→1 Breakpoint Verification',
    summary:
      'Inspect every nav chrome (top-bar, bottom-bar, drawer, 64px TV rail) and short-height hero clamp live via Inspect Layout without waiting for QA builds.',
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
    headline: 'Zero-Framework Maximum-Strict TypeScript Across 14 Granular Packages',
    summary:
      'Authored in maximum-strict TypeScript (consumable by both plain JS and strict TS apps) with deterministic BaseElement teardown, zero React/Vue lock-in, and DI MediaBackendContract isolation.',
    metrics: Object.freeze([
      m('Core + Platform Gzip', '48.43 KB (budget <= 55 KB)'),
      m('10k-Item TV Recycler', '<= 14 mounted DOM nodes'),
      m('Decoder Teardown', '0 leaked ObjectURLs / <video> decoders'),
    ]),
    highlights: Object.freeze([
      'Every UI component is SSR-safe, Shadow-DOM encapsulated, and strictly typed with zero any or ts-ignore hatches.',
      'Server-Driven UI (<sbc-sdui-page>), Multi-CDN ABR, and RFC-005 Display Matrix compose via clean semver workspaces.',
    ]),
  }),
  Object.freeze({
    id: 'em-pm',
    label: 'EM / PM',
    headline: 'Ship Once Across 14 Targets with Zero Re-Platform Churn',
    summary:
      'Eliminate duplicated Web, Smart TV, and Console feature backlogs and ship layout changes instantaneously via SDUI + feature kill-switches.',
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
    summary:
      'MIT-licensed browser-standard architecture insulates multi-year client roadmaps from framework rewrites and single-backend lock-in.',
    metrics: Object.freeze([
      m('Annual Eng Leverage', '$252k–$396k/yr (6-eng multi-OEM team)'),
      m('CDN / RAM Savings', '65–78% smaller core runtime gzip'),
      m('Governance Floor', 'RFC v2.17 (42 rules) + OIDC publish'),
    ]),
    highlights: Object.freeze([
      'Swap Jellyfin, commercial OTT, or custom backends through MediaBackendContract with zero UI rewrites.',
      'Strict ES2017 legacy exports keep 2018–2026 Smart TV fleets on one unified release train.',
    ]),
  }),
  Object.freeze({
    id: 'founder',
    label: 'Founder / CEO',
    headline: 'Launch Web, Mobile, Smart TV & Console Together on One Lean Team',
    summary:
      'Reach living-room TVs and browsers simultaneously without hiring parallel Tizen, webOS, and Web client teams or paying proprietary SDK seat taxes.',
    metrics: Object.freeze([
      m('Time-to-Living-Room', '1 codebase -> 14 OEM targets'),
      m('License & SDK Tax', '$0 MIT · zero vendor lock-in'),
      m('Incident Hotfix MTTR', '< 60s via SDUI & kill-switches'),
    ]),
    highlights: Object.freeze([
      'Ship Smart TV, Console, Mobile, and Web from day 1 instead of delaying living-room distribution by 9–12 months.',
      'Pass enterprise due diligence faster with automated CI size budgets, coverage floors, and Sigstore npm provenance.',
    ]),
  }),
  Object.freeze({
    id: 'researcher',
    label: 'Academic / CS Researcher',
    headline: 'Deterministic Layout Lattice, O(1) Virtualized DOM & Executable RFC Specs',
    summary:
      'Models responsive layout as a pure function f(DeviceContext, ContainerDimensions, Override) -> Layout, bounds 10k-item DOM cardinality to O(1), and verifies 42 AST/semantic invariants in CI.',
    metrics: Object.freeze([
      m('Virtual List Space Bound', 'O(1) <= 14 DOM nodes @ n = 10,000'),
      m('Executable Spec Suite', '42 RFC rules verified in CI (v2.17)'),
      m('Soak Invariant Proof', '0 ObjectURL / decoder leaks (50 cycles)'),
    ]),
    highlights: Object.freeze([
      'Acyclic 14-package workspace DAG enables deterministic blast-radius analysis via npm run graph:impact.',
      'Clean-room VAST/VMAP, BIF, ZIP/CBZ/EPUB/PDF, WebVTT/ASS parsers & Shadow-DOM WCAG audits run reproducibly in Node.',
    ]),
  }),
]);
