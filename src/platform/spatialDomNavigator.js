/**
 * Real DOM-measured LRUD Spatial Navigation engine (`getBoundingClientRect()`)
 * with open Shadow DOM traversal, modal focus trapping, and smooth focus centering
 * for Smart TVs and Game Consoles.
 */

const FOCUSABLE_SELECTOR =
  '[data-focusable], button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function collectFocusableElements(root) {
  const results = [];
  if (!root || typeof root.querySelectorAll !== 'function') return results;

  function walk(node) {
    if (!node) return;
    if (typeof node.querySelectorAll === 'function') {
      const nodes = node.querySelectorAll('*');
      for (const el of nodes) {
        if (typeof el.matches === 'function' && el.matches(FOCUSABLE_SELECTOR)) {
          results.push(el);
        }
        if (el.shadowRoot) {
          walk(el.shadowRoot);
        }
      }
    }
  }

  walk(root);
  return results;
}

export function findNearestRectInDirection(currentRect, candidates, direction) {
  if (!currentRect || !Array.isArray(candidates) || candidates.length === 0) {
    return null;
  }

  const cx = currentRect.left + currentRect.width / 2;
  const cy = currentRect.top + currentRect.height / 2;

  let best = null;
  let bestScore = Infinity;

  for (const item of candidates) {
    const r = item.rect;
    if (!r || (r.width === 0 && r.height === 0)) continue;
    const tx = r.left + r.width / 2;
    const ty = r.top + r.height / 2;
    const dx = tx - cx;
    const dy = ty - cy;

    let primary = 0;
    let orthogonal = 0;
    if (direction === 'right' && dx > 1) {
      primary = dx;
      orthogonal = Math.abs(dy);
    } else if (direction === 'left' && dx < -1) {
      primary = -dx;
      orthogonal = Math.abs(dy);
    } else if (direction === 'down' && dy > 1) {
      primary = dy;
      orthogonal = Math.abs(dx);
    } else if (direction === 'up' && dy < -1) {
      primary = -dy;
      orthogonal = Math.abs(dx);
    } else {
      continue;
    }

    // Weight orthogonal drift heavily so horizontal rails stay on-row unless intentional
    const score = primary + orthogonal * 2.75;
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
} = {}) {
  let trapRoot = null;
  let activeElement = null;

  function setFocusTrap(containerOrNull) {
    trapRoot = containerOrNull || null;
  }

  function getCandidates() {
    const scope = trapRoot || rootContainer;
    const elements = collectFocusableElements(scope);
    return elements
      .filter((el) => typeof el.getBoundingClientRect === 'function')
      .map((el) => ({ element: el, rect: el.getBoundingClientRect() }));
  }

  function focusElement(el) {
    if (!el) return null;
    activeElement = el;
    if (typeof el.focus === 'function') el.focus();
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
    if (eventBus) eventBus.emit('spatial:focus', { element: el });
    return el;
  }

  function move(direction) {
    const candidates = getCandidates();
    if (candidates.length === 0) return null;

    if (!activeElement || !candidates.some((c) => c.element === activeElement)) {
      return focusElement(candidates[0].element);
    }

    const current = candidates.find((c) => c.element === activeElement);
    const others = candidates.filter((c) => c.element !== activeElement);
    const next = findNearestRectInDirection(current.rect, others, direction);
    return next ? focusElement(next.element) : activeElement;
  }

  return Object.freeze({
    move,
    focusElement,
    setFocusTrap,
    getActiveElement: () => activeElement,
    getCandidates,
  });
}
