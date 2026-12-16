import type { EventBus } from '@openwebclient/core/types';
import type {
  SpatialCandidate,
  SpatialDirection,
  SpatialDomNavigator,
  SpatialElementLike,
  SpatialNodeLike,
  SpatialRectLike,
} from './spatialDomTypes.ts';

export type {
  SpatialCandidate,
  SpatialDirection,
  SpatialDomNavigator,
  SpatialElementLike,
  SpatialNodeLike,
  SpatialRectLike,
};

/** Weights perpendicular offset higher so 10-foot D-pad moves stay aligned within rows/columns. */
const DOM_ORTHOGONAL_PENALTY = 2.75;

const FOCUSABLE_SELECTOR =
  '[data-focusable], button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function collectFocusableElements(root: SpatialNodeLike | null | undefined): SpatialElementLike[] {
  if (!root || typeof root.querySelectorAll !== 'function') return [];

  const results: SpatialElementLike[] = [];

  function walk(node: SpatialNodeLike | null | undefined): void {
    if (!node || typeof node.querySelectorAll !== 'function') return;

    for (const el of Array.from(node.querySelectorAll('*'))) {
      if (typeof el.matches === 'function' && el.matches(FOCUSABLE_SELECTOR)) {
        results.push(el);
      }

      if (el.shadowRoot) {
        walk(el.shadowRoot);
      }
    }
  }

  walk(root);

  return results;
}

export function findNearestRectInDirection(
  currentRect: SpatialRectLike | null | undefined,
  candidates: ReadonlyArray<SpatialCandidate>,
  direction: SpatialDirection | string,
): SpatialCandidate | null {
  if (!currentRect || !Array.isArray(candidates) || candidates.length === 0) return null;

  const cx = currentRect.left + currentRect.width / 2;
  const cy = currentRect.top + currentRect.height / 2;
  let best: SpatialCandidate | null = null;
  let bestScore = Infinity;

  for (const item of candidates) {
    const r = item.rect;
    if (!r || (r.width === 0 && r.height === 0)) continue;

    const dx = r.left + r.width / 2 - cx;
    const dy = r.top + r.height / 2 - cy;

    let primary = 0;
    let orthogonal = 0;

    if (direction === 'right' && dx > 1) { primary = dx; orthogonal = Math.abs(dy); }
    else if (direction === 'left' && dx < -1) { primary = -dx; orthogonal = Math.abs(dy); }
    else if (direction === 'down' && dy > 1) { primary = dy; orthogonal = Math.abs(dx); }
    else if (direction === 'up' && dy < -1) { primary = -dy; orthogonal = Math.abs(dx); }
    else continue;

    const score = primary + orthogonal * DOM_ORTHOGONAL_PENALTY;
    if (score < bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return best;
}

export function createSpatialDomNavigator({
  rootContainer,
  eventBus = null,
}: {
  rootContainer?: SpatialNodeLike | null;
  eventBus?: EventBus | null;
} = {}): SpatialDomNavigator {
  let trapRoot: SpatialNodeLike | null = null;
  let activeElement: SpatialElementLike | null = null;

  function getCandidates(): SpatialCandidate[] {
    const scope = trapRoot || rootContainer;

    return collectFocusableElements(scope)
      .filter((el) => typeof el.getBoundingClientRect === 'function')
      .map((el) => ({ element: el, rect: el.getBoundingClientRect!() }));
  }

  function focusElement(el: SpatialElementLike | null | undefined): SpatialElementLike | null {
    if (!el) return null;

    activeElement = el;
    if (typeof el.focus === 'function') el.focus();
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
    if (eventBus) eventBus.emit('spatial:focus', { element: el });

    return el;
  }

  function move(direction: SpatialDirection | string): SpatialElementLike | null {
    const candidates = getCandidates();
    const first = candidates[0];
    if (!first) return null;

    const current = activeElement ? candidates.find((c) => c.element === activeElement) : undefined;
    if (!current) return focusElement(first.element);

    const others = candidates.filter((c) => c.element !== activeElement);
    const next = findNearestRectInDirection(current.rect, others, direction);

    return next ? focusElement(next.element) : activeElement;
  }

  return Object.freeze({
    move,
    focusElement,
    setFocusTrap(containerOrNull: SpatialNodeLike | null | undefined) {
      trapRoot = containerOrNull || null;
    },
    getActiveElement: () => activeElement,
    getCandidates,
  });
}
