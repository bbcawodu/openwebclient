/** Stable identifier for each quest step in the Workbench Guided Walkthrough. */
export type GuidedTourStepId = 'player' | 'layout' | 'role';

/** Declarative definition for one Interactive Guided Walkthrough quest step (RFC-005 Section 2.5). */
export interface GuidedTourStep {
  readonly id: GuidedTourStepId;
  readonly stepNumber: number;
  readonly title: string;
  readonly why: string;
  readonly ctaLabel: string;
}

/** Minimal button contract used by `mountGuidedTourBar` for browser and Node tests. */
export interface GuidedTourButtonLike {
  getAttribute(name: string): string | null;
  addEventListener(type: string, listener: () => void): void;
}

/** Minimal host container contract accepted by `mountGuidedTourBar`. */
export interface GuidedTourContainerLike {
  innerHTML: string;
  hidden: boolean;
  setAttribute(name: string, value: string): void;
  querySelectorAll(selector: string): Iterable<GuidedTourButtonLike>;
}

/** Minimal persistence storage contract for remembering 1-click dismissal safely. */
export interface GuidedTourStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Options accepted by `mountGuidedTourBar`. */
export interface GuidedTourBarOptions {
  readonly storage?: GuidedTourStorageLike | null;
  readonly storageKey?: string;
  readonly onStepAction?: (stepId: GuidedTourStepId) => void;
  readonly onDismiss?: () => void;
}

/** Snapshot of the current Guided Walkthrough completion & dismissal state. */
export interface GuidedTourSnapshot {
  readonly dismissed: boolean;
  readonly completedSteps: ReadonlyArray<GuidedTourStepId>;
  readonly completedCount: number;
  readonly totalCount: number;
  readonly allDone: boolean;
}

/** Imperative controller returned by `mountGuidedTourBar`. */
export interface GuidedTourController {
  completeStep(stepId: GuidedTourStepId): boolean;
  dismiss(): void;
  reopen(): void;
  getState(): GuidedTourSnapshot;
}

/** Default session storage key for persisting Guided Tour dismissal. */
export const GUIDED_TOUR_STORAGE_KEY = 'openclient.workbench.guidedTourDismissed.v1';

/** Set-Theory-Game-style 3-step Interactive Guided Walkthrough quests (RFC-005 Section 2.5). */
export const GUIDED_TOUR_STEPS: ReadonlyArray<GuidedTourStep> = Object.freeze([
  Object.freeze({
    id: 'player',
    stepNumber: 1,
    title: 'Try the Cinema Player',
    why: 'Watch adaptive DASH/HLS playback with live captions run in pure browser Web Components — zero React or Vue.',
    ctaLabel: 'Open Player',
  }),
  Object.freeze({
    id: 'layout',
    stepNumber: 2,
    title: "Open the Layout Inspector (Shift+D or 'Inspect Layout') and test Mobile or Smart TV",
    why: 'See one codebase reshape live into touch Mobile or 10ft Smart TV D-pad mode with zero reload.',
    ctaLabel: 'Inspect Layout',
  }),
  Object.freeze({
    id: 'role',
    stepNumber: 3,
    title: 'Switch your Role Perspective (Product Designer → Researcher)',
    why: 'Compare verified savings, Smart TV memory budgets, and formal invariants across all 6 stakeholder roles.',
    ctaLabel: 'Explore Roles',
  }),
]);

const VALID_STEP_IDS: ReadonlySet<string> = new Set(GUIDED_TOUR_STEPS.map((s) => s.id));

function isGuidedTourStepId(value: string | null): value is GuidedTourStepId {
  return value !== null && VALID_STEP_IDS.has(value);
}

function readDismissedFlag(storage: GuidedTourStorageLike | null, key: string): boolean {
  if (!storage) return false;

  try {
    return storage.getItem(key) === '1';
  } catch {
    // Storage access can throw in restricted or private browser sandboxes; default to visible.
    return false;
  }
}

function writeDismissedFlag(storage: GuidedTourStorageLike | null, key: string, dismissed: boolean): void {
  if (!storage) return;

  try {
    if (dismissed) storage.setItem(key, '1');
    else storage.removeItem(key);
  } catch {
    // Ignore storage quota or sandbox errors; in-memory dismissal remains active for this session.
  }
}

function renderStepCardHtml(step: GuidedTourStep, done: boolean): string {
  const marker = done ? '&#10003;' : String(step.stepNumber);

  return `<li class="tour-step${done ? ' is-done' : ''}" data-tour-step="${step.id}" data-step-done="${done ? 'true' : 'false'}"><div class="tour-step-top"><span class="tour-badge" aria-hidden="true">${marker}</span><strong class="tour-step-title">${step.title}</strong></div><p class="tour-step-why">${step.why}</p><button type="button" class="tour-cta" data-tour-action="${step.id}">${done ? 'Completed' : step.ctaLabel}</button></li>`;
}

/** Mounts the 1-click dismissible Set-Theory-Game-style Guided Walkthrough Quest Bar in the Workbench. */
export function mountGuidedTourBar(
  rootEl: GuidedTourContainerLike | null,
  options: GuidedTourBarOptions = {},
): GuidedTourController {
  const storageKey = options.storageKey ?? GUIDED_TOUR_STORAGE_KEY;
  const storage = options.storage ?? null;
  const completed = new Set<GuidedTourStepId>();
  let dismissed = readDismissedFlag(storage, storageKey);

  const snapshot = (): GuidedTourSnapshot => {
    const completedSteps = GUIDED_TOUR_STEPS.filter((s) => completed.has(s.id)).map((s) => s.id);

    return Object.freeze({
      dismissed,
      completedSteps: Object.freeze(completedSteps),
      completedCount: completedSteps.length,
      totalCount: GUIDED_TOUR_STEPS.length,
      allDone: completedSteps.length === GUIDED_TOUR_STEPS.length,
    });
  };

  const draw = (): void => {
    if (!rootEl) return;

    const state = snapshot();
    rootEl.hidden = state.dismissed;
    rootEl.setAttribute('data-tour-dismissed', state.dismissed ? 'true' : 'false');
    rootEl.setAttribute('data-tour-complete', state.allDone ? 'true' : 'false');

    if (state.dismissed) {
      rootEl.innerHTML = '';
      return;
    }

    const progressLabel = state.allDone
      ? `3/3 Quests Complete — Ready to explore freely`
      : `${state.completedCount}/${state.totalCount} Completed · Auto-checks as you click`;
    const itemsHtml = GUIDED_TOUR_STEPS.map((s) => renderStepCardHtml(s, completed.has(s.id))).join('');

    rootEl.innerHTML = `<div class="tour-head"><div><span class="role-eyebrow">Interactive Guided Walkthrough</span><h2 class="tour-heading">Try OpenClient in 30 Seconds</h2></div><div class="tour-controls"><span class="tour-progress" aria-live="polite">${progressLabel}</span><button type="button" class="tour-dismiss" data-tour-action="dismiss" aria-label="Dismiss guided walkthrough">Dismiss</button></div></div><ol class="tour-steps">${itemsHtml}</ol>`;

    for (const btn of rootEl.querySelectorAll('button[data-tour-action]')) {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-tour-action');
        if (action === 'dismiss') {
          dismissed = true;
          writeDismissedFlag(storage, storageKey, true);
          draw();
          options.onDismiss?.();
        } else if (isGuidedTourStepId(action)) {
          options.onStepAction?.(action);
        }
      });
    }
  };

  draw();

  return {
    completeStep: (stepId) => {
      if (!isGuidedTourStepId(stepId) || completed.has(stepId)) return false;

      completed.add(stepId);
      draw();
      return true;
    },
    dismiss: () => {
      if (dismissed) return;

      dismissed = true;
      writeDismissedFlag(storage, storageKey, true);
      draw();
      options.onDismiss?.();
    },
    reopen: () => {
      if (!dismissed) return;

      dismissed = false;
      writeDismissedFlag(storage, storageKey, false);
      draw();
    },
    getState: snapshot,
  };
}
