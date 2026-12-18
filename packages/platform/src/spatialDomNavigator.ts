import type { EventBus } from '@openwebclient/core/types';
import { collectFocusableElements, findNearestRectInDirection } from './spatialDomGeometry.ts';
import type {
  SpatialCandidate,
  SpatialDirection,
  SpatialDomNavigator,
  SpatialElementLike,
  SpatialNodeLike,
  SpatialRectLike,
} from './spatialDomTypes.ts';

export { collectFocusableElements, findNearestRectInDirection } from './spatialDomGeometry.ts';
export type {
  SpatialCandidate,
  SpatialDirection,
  SpatialDomNavigator,
  SpatialElementLike,
  SpatialNodeLike,
  SpatialRectLike,
};

/** Creates a Shadow-DOM-aware 10-foot directional focus navigator with TV-safe scroll & overlay recovery. */
export function createSpatialDomNavigator({
  rootContainer,
  eventBus = null,
  scrollBehavior = 'auto',
}: {
  rootContainer?: SpatialNodeLike | null;
  eventBus?: EventBus | null;
  scrollBehavior?: 'auto' | 'smooth';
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
      try {
        el.scrollIntoView({ behavior: scrollBehavior, block: 'nearest', inline: 'center' });
      } catch {
        try { el.scrollIntoView(false); } catch { /* legacy TV WebView fallback */ }
      }
    }
    if (eventBus) eventBus.emit('spatial:focus', { element: el });

    return el;
  }

  function resolveDeepActiveElement(): SpatialElementLike | null {
    if (typeof document === 'undefined') return activeElement;

    let current: Element | null = document.activeElement;
    while (current && current.shadowRoot && current.shadowRoot.activeElement) {
      current = current.shadowRoot.activeElement;
    }

    return (current as SpatialElementLike | null) || activeElement;
  }

  function move(direction: SpatialDirection | string): SpatialElementLike | null {
    const candidates = getCandidates();
    const first = candidates[0];
    if (!first) return null;

    const focused = resolveDeepActiveElement();
    const current = focused ? candidates.find((c) => c.element === focused) : undefined;
    if (!current) return focusElement(first.element);

    const others = candidates.filter((c) => c.element !== current.element);
    const next = findNearestRectInDirection(current.rect, others, direction);

    return next ? focusElement(next.element) : current.element;
  }

  function recoverFocus(): SpatialElementLike | null {
    const candidates = getCandidates();
    if (activeElement && activeElement.isConnected !== false) {
      const stillPresent = candidates.find((c) => c.element === activeElement);
      if (stillPresent) return focusElement(stillPresent.element);
    }

    const first = candidates[0];
    return first ? focusElement(first.element) : null;
  }

  return Object.freeze({
    move,
    focusElement,
    setFocusTrap(containerOrNull: SpatialNodeLike | null | undefined) {
      trapRoot = containerOrNull || null;
    },
    getActiveElement: () => activeElement,
    recoverFocus,
    getCandidates,
  });
}
