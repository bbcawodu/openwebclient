/**
 * Viewport bounding box in CSS pixels used for directional focus distance scoring.
 */
export interface SpatialRectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Structural DOM container capable of querying descendant elements for focus discovery.
 */
export interface SpatialNodeLike {
  children?: ArrayLike<SpatialElementLike>;
  querySelectorAll?(selector: string): Iterable<SpatialElementLike> | ArrayLike<SpatialElementLike>;
}

/**
 * Focusable DOM or Shadow-DOM element inspected and focused by spatial navigation.
 */
export interface SpatialElementLike extends SpatialNodeLike {
  hidden?: boolean;
  inert?: boolean;
  getAttribute?(name: string): string | null;
  matches?(selector: string): boolean;
  shadowRoot?: SpatialNodeLike | null;
  isConnected?: boolean;
  getBoundingClientRect?(): SpatialRectLike;
  focus?(): void;
  scrollIntoView?(options?: ScrollIntoViewOptions | boolean): void;
}

/**
 * Focusable element paired with its measured viewport rectangle.
 */
export interface SpatialCandidate {
  element: SpatialElementLike;
  rect: SpatialRectLike;
}

export type SpatialDirection = 'up' | 'down' | 'left' | 'right';

/**
 * Shadow-DOM-aware directional focus navigator for TV remotes and console D-pads.
 */
export interface SpatialDomNavigator {
  move(direction: SpatialDirection | string): SpatialElementLike | null;
  focusElement(el: SpatialElementLike | null | undefined): SpatialElementLike | null;
  setFocusTrap(containerOrNull: SpatialNodeLike | null | undefined): void;
  getActiveElement(): SpatialElementLike | null;
  recoverFocus(): SpatialElementLike | null;
  getCandidates(): SpatialCandidate[];
}
