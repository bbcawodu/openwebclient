import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  GUIDED_TOUR_STEPS,
  GUIDED_TOUR_STORAGE_KEY,
  mountGuidedTourBar,
  type GuidedTourContainerLike,
  type GuidedTourStepId,
  type GuidedTourStorageLike,
} from '../workbench/guidedTourBar.ts';
import {
  ROLE_PERSPECTIVES,
  mountRolePerspectiveSwitcher,
  type RolePanelContainerLike,
  type RolePerspectiveId,
} from '../workbench/rolePerspectivePanel.ts';
import { MockElement, MockShadowRoot } from './helpers/domTestHarness.ts';

interface MockHostContainer extends GuidedTourContainerLike, RolePanelContainerLike {
  readonly root: MockShadowRoot;
  readonly attrs: Map<string, string>;
  querySelectorAll(selector: string): MockElement[];
  querySelector(selector: string): MockElement | null;
}

function createMockContainer(): MockHostContainer {
  const root = new MockShadowRoot();
  const attrs = new Map<string, string>();

  return {
    root,
    attrs,
    hidden: false,
    get innerHTML(): string {
      return root.innerHTML;
    },
    set innerHTML(html: string) {
      root.innerHTML = html;
    },
    setAttribute(name: string, value: string): void {
      attrs.set(name, value);
    },
    querySelectorAll(selector: string): MockElement[] {
      return root.querySelectorAll(selector);
    },
    querySelector(selector: string): MockElement | null {
      return root.querySelector(selector);
    },
  };
}

function createMemoryStorage(): GuidedTourStorageLike & { readonly map: Map<string, string> } {
  const map = new Map<string, string>();

  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('Workbench 6-Role Stakeholder Perspective Switcher', () => {
  it('should render all 6 stakeholder role tabs and switch panel content on tab click', () => {
    const host = createMockContainer();
    const selectedHistory: RolePerspectiveId[] = [];
    const controller = mountRolePerspectiveSwitcher(host, {
      onSelectRole: (id) => selectedHistory.push(id),
    });

    assert.equal(ROLE_PERSPECTIVES.length, 6);
    assert.deepEqual(
      ROLE_PERSPECTIVES.map((r) => r.label),
      ['Product Designer', 'Staff Engineer', 'EM / PM', 'CTO', 'Founder / CEO', 'Academic / CS Researcher'],
    );
    assert.equal(controller.getActiveRole(), 'designer');
    assert.equal(host.querySelectorAll('button[data-role-tab]').length, 6);
    assert.equal(host.querySelector('button[data-role-tab="designer"]')?.getAttribute('aria-selected'), 'true');

    host.querySelector('button[data-role-tab="staff"]')?.click();
    assert.equal(controller.getActiveRole(), 'staff');
    assert.match(host.innerHTML, /authored in maximum-strict TypeScript \(consumable by both plain JS and strict TS apps\)/i);

    host.querySelector('button[data-role-tab="founder"]')?.click();
    assert.equal(controller.getActiveRole(), 'founder');
    assert.match(host.innerHTML, /Launch Web, Mobile, Smart TV & Console Together/);
    assert.match(host.innerHTML, /\$0 MIT/);

    host.querySelector('button[data-role-tab="researcher"]')?.click();
    assert.equal(controller.getActiveRole(), 'researcher');
    assert.match(host.innerHTML, /42 RFC rules verified in CI \(v2\.17\)/);
    assert.equal(host.querySelector('button[data-role-tab="researcher"]')?.getAttribute('aria-selected'), 'true');
    assert.deepEqual(selectedHistory, ['staff', 'founder', 'researcher']);
  });

  it('should handle imperative selectRole transitions and null mount hosts safely', () => {
    const nullController = mountRolePerspectiveSwitcher(null);
    assert.equal(nullController.getActiveRole(), 'designer');
    assert.equal(nullController.selectRole('cto'), true);
    assert.equal(nullController.selectRole('cto'), false);
    assert.equal(nullController.getActiveRole(), 'cto');
  });
});

describe('Workbench Interactive Guided Walkthrough Quest Bar (RFC-005 Section 2.5)', () => {
  it('should render 3 everyday-verb quest steps and auto-check progress from 0/3 to 3/3 on real interactions', () => {
    const tourHost = createMockContainer();
    const roleHost = createMockContainer();
    const ctaClicks: GuidedTourStepId[] = [];

    const tour = mountGuidedTourBar(tourHost, {
      onStepAction: (stepId) => ctaClicks.push(stepId),
    });
    mountRolePerspectiveSwitcher(roleHost, {
      onSelectRole: () => {
        tour.completeStep('role');
      },
    });

    assert.equal(GUIDED_TOUR_STEPS.length, 3);
    assert.match(tourHost.innerHTML, /Try the Cinema Player/);
    assert.match(tourHost.innerHTML, /Open the Layout Inspector \(Shift\+D or 'Inspect Layout'\) and test Mobile or Smart TV/);
    assert.match(tourHost.innerHTML, /Switch your Role Perspective \(Product Designer → Researcher\)/);
    assert.equal(tour.getState().completedCount, 0);
    assert.equal(tourHost.attrs.get('data-tour-complete'), 'false');

    tourHost.querySelector('button[data-tour-action="player"]')?.click();
    assert.deepEqual(ctaClicks, ['player']);

    assert.equal(tour.completeStep('player'), true);
    assert.equal(tour.completeStep('player'), false);
    assert.equal(tour.getState().completedCount, 1);
    assert.match(tourHost.innerHTML, /1\/3 Completed/);

    assert.equal(tour.completeStep('layout'), true);
    assert.equal(tour.getState().completedCount, 2);
    assert.match(tourHost.innerHTML, /2\/3 Completed/);

    // Clicking a real role tab auto-checks Step 3 ('role')
    roleHost.querySelector('button[data-role-tab="researcher"]')?.click();
    assert.equal(tour.getState().completedCount, 3);
    assert.equal(tour.getState().allDone, true);
    assert.equal(tourHost.attrs.get('data-tour-complete'), 'true');
    assert.match(tourHost.innerHTML, /3\/3 Quests Complete/);
  });

  it('should dismiss in 1 click, persist dismissal to storage, reopen cleanly, and tolerate storage errors', () => {
    const host = createMockContainer();
    const storage = createMemoryStorage();
    let dismissedCount = 0;

    const tour = mountGuidedTourBar(host, {
      storage,
      onDismiss: () => {
        dismissedCount += 1;
      },
    });

    assert.equal(host.hidden, false);
    host.querySelector('button[data-tour-action="dismiss"]')?.click();

    assert.equal(host.hidden, true);
    assert.equal(tour.getState().dismissed, true);
    assert.equal(host.attrs.get('data-tour-dismissed'), 'true');
    assert.equal(host.innerHTML, '');
    assert.equal(storage.map.get(GUIDED_TOUR_STORAGE_KEY), '1');
    assert.equal(dismissedCount, 1);

    // Remounting with persisted dismissal starts hidden
    const remountHost = createMockContainer();
    const remounted = mountGuidedTourBar(remountHost, { storage });
    assert.equal(remountHost.hidden, true);
    assert.equal(remounted.getState().dismissed, true);

    remounted.reopen();
    assert.equal(remountHost.hidden, false);
    assert.equal(storage.map.has(GUIDED_TOUR_STORAGE_KEY), false);

    // Restricted/sandboxed storage throwing errors degrades gracefully
    const brokenStorage: GuidedTourStorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    const safeHost = createMockContainer();
    const safeTour = mountGuidedTourBar(safeHost, { storage: brokenStorage });
    assert.equal(safeHost.hidden, false);
    safeTour.dismiss();
    assert.equal(safeHost.hidden, true);
  });
});
