import type { SpatialCandidate, SpatialDirection, SpatialElementLike, SpatialNodeLike, SpatialRectLike } from './spatialDomTypes.ts';

/** Weights perpendicular offset higher so 10-foot D-pad moves stay aligned within rows/columns. */
const DOM_ORTHOGONAL_PENALTY = 2.75;

const FOCUSABLE_SELECTOR =
  '[data-focusable], button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function isHiddenSubtree(el: SpatialElementLike): boolean {
  if (el.hidden || el.inert) return true;
  if (el.getAttribute?.('aria-hidden') === 'true') return true;

  if (typeof getComputedStyle === 'function' && typeof Element !== 'undefined' && el instanceof Element) {
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return true;
  }

  return false;
}

/** Recursively collects visible, focusable Light-DOM and Shadow-DOM elements inside `root`. */
export function collectFocusableElements(root: SpatialNodeLike | null | undefined): SpatialElementLike[] {
  if (!root || typeof root.querySelectorAll !== 'function') return [];

  const results: SpatialElementLike[] = [];

  function walk(node: SpatialNodeLike | null | undefined): void {
    if (!node || typeof node.querySelectorAll !== 'function') return;

    const children =
      'children' in node && node.children
        ? Array.from(node.children as ArrayLike<SpatialElementLike>)
        : Array.from(node.querySelectorAll('*'));

    for (const el of children) {
      if (isHiddenSubtree(el)) continue;
      if (typeof el.matches === 'function' && el.matches(FOCUSABLE_SELECTOR)) results.push(el);
      if (el.shadowRoot) walk(el.shadowRoot);
      if (node.children) walk(el);
    }
  }

  walk(root);
  return results;
}

/** Finds the closest directional spatial focus candidate weighted to prefer row/column alignment. */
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
