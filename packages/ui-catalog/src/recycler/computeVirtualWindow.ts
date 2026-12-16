/** Viewport geometry and scroll offset inputs (in pixels) for virtual rail windowing. */
export interface ComputeVirtualWindowOptions {
  totalItems?: number;
  itemSize?: number;
  viewportSize?: number;
  scrollOffset?: number;
  overscan?: number;
}

/** Computed visible item index bounds and pixel track offsets for a virtualized rail. */
export interface VirtualWindow {
  startIndex: number;
  endIndex: number;
  visibleCount: number;
  offsetPx: number;
  totalWidthPx: number;
}

export function computeVirtualWindow({
  totalItems = 0,
  itemSize = 212,
  viewportSize = 1080,
  scrollOffset = 0,
  overscan = 2,
}: ComputeVirtualWindowOptions = {}): VirtualWindow {
  const safeTotal = Math.max(0, Math.floor(totalItems));
  const safeItemSize = Math.max(1, Number(itemSize) || 212);
  const safeViewport = Math.max(safeItemSize, Number(viewportSize) || 1080);
  const safeScroll = Math.max(0, Number(scrollOffset) || 0);
  const safeOverscan = Math.max(0, Math.floor(overscan));

  if (safeTotal === 0) {
    return {
      startIndex: 0,
      endIndex: -1,
      visibleCount: 0,
      offsetPx: 0,
      totalWidthPx: 0,
    };
  }

  const firstVisible = Math.floor(safeScroll / safeItemSize);
  const itemsInView = Math.ceil(safeViewport / safeItemSize);
  const startIndex = Math.max(0, firstVisible - safeOverscan);
  const endIndex = Math.min(safeTotal - 1, firstVisible + itemsInView + safeOverscan);

  return {
    startIndex,
    endIndex,
    visibleCount: endIndex - startIndex + 1,
    offsetPx: startIndex * safeItemSize,
    totalWidthPx: safeTotal * safeItemSize,
  };
}
