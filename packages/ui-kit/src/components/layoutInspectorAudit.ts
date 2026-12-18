import type { ContainerDisplayMatrixController } from '../layout/containerLayoutObserver.ts';
import { sampleContinuousScaleSteps } from '../layout/displayMatrix.ts';
import type { DisplayLayoutMode } from '../layout/displayTypes.ts';

/** Bounding-box structure used for pure element containment checks. */
export interface ContainmentRectLike {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

/** Structural DOM element subset inspected by `measureElementBoxLeaks`. */
export interface ContainmentNodeLike {
  readonly tagName?: string;
  readonly parentElement?: ContainmentNodeLike | null;
  getBoundingClientRect?: () => ContainmentRectLike;
  querySelectorAll?: (selector: string) => Iterable<ContainmentNodeLike>;
}

/** Single step result recorded during a `0 -> 1` continuous sweep containment audit. */
export interface LayoutSweepStepResult {
  readonly scale: number;
  readonly width: number;
  readonly mode: DisplayLayoutMode;
  readonly leaks: number;
}

/** Full report emitted after executing a `0 -> 1` continuous sweep containment audit. */
export interface LayoutSweepAuditReport {
  readonly totalSteps: number;
  readonly totalLeaks: number;
  readonly passed: boolean;
  readonly steps: ReadonlyArray<LayoutSweepStepResult>;
}

const CONTAINMENT_TOLERANCE_PX = 2;

function exceedsParent(child: ContainmentRectLike, parent: ContainmentRectLike): boolean {
  if (child.width <= 0 || child.height <= 0 || parent.width <= 0 || parent.height <= 0) return false;
  return (
    child.left < parent.left - CONTAINMENT_TOLERANCE_PX ||
    child.right > parent.right + CONTAINMENT_TOLERANCE_PX ||
    child.top < parent.top - CONTAINMENT_TOLERANCE_PX ||
    child.bottom > parent.bottom + CONTAINMENT_TOLERANCE_PX
  );
}

/** Counts HTML control/card and SVG `<text>` box-containment leaks inside `rootEl`. */
export function measureElementBoxLeaks(rootEl: ContainmentNodeLike | null | undefined): number {
  if (!rootEl || typeof rootEl.getBoundingClientRect !== 'function' || typeof rootEl.querySelectorAll !== 'function') {
    return 0;
  }

  const rootRect = rootEl.getBoundingClientRect();
  if (rootRect.width <= 0 || rootRect.height <= 0) return 0;

  let leaks = 0;

  for (const textNode of rootEl.querySelectorAll('svg text')) {
    const parentRect = textNode.parentElement?.getBoundingClientRect?.();
    const textRect = textNode.getBoundingClientRect?.();
    if (parentRect && textRect && exceedsParent(textRect, parentRect)) leaks += 1;
  }

  for (const child of rootEl.querySelectorAll('button, a, input, select, [data-contain-check]')) {
    const childRect = child.getBoundingClientRect?.();
    if (childRect && (childRect.right > rootRect.right + CONTAINMENT_TOLERANCE_PX || childRect.left < rootRect.left - CONTAINMENT_TOLERANCE_PX)) {
      leaks += 1;
    }
  }

  return leaks;
}

/** Sweeps `controller` continuously from `0 -> 1` (`320px -> 1920px`), measuring box leaks at every step, then restores prior state. */
export function runContinuousSweepAudit(
  controller: ContainerDisplayMatrixController,
  targetEl?: ContainmentNodeLike | null,
  steps = 11,
): LayoutSweepAuditReport {
  const prev = controller.getLayout();
  const samples = sampleContinuousScaleSteps(steps);
  const results: LayoutSweepStepResult[] = [];
  let totalLeaks = 0;

  for (const sample of samples) {
    const resolved = controller.setOverrideScale(sample.scale);
    const leaks = measureElementBoxLeaks(targetEl);
    totalLeaks += leaks;
    results.push(Object.freeze({ scale: sample.scale, width: sample.width, mode: resolved.mode, leaks }));
  }

  if (prev.strictBinding) {
    controller.setStrictBinding(true);
  } else if (prev.overrideSource === 'scale') {
    controller.setOverrideScale(prev.scale01);
  } else if (prev.overrideSource === 'api' && prev.containerWidth > 0 && prev.containerHeight > 0) {
    controller.setOverrideDimensions({ width: prev.containerWidth, height: prev.containerHeight });
  } else {
    controller.setOverrideMode(prev.mode);
  }

  return Object.freeze({
    totalSteps: results.length,
    totalLeaks,
    passed: totalLeaks === 0,
    steps: Object.freeze(results),
  });
}
