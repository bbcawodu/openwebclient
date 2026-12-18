/** Capability and user-preference flags gating ambient muted video previews. */
export interface AmbientPreviewGateInput {
  readonly reducedMotion?: boolean;
  readonly lowMemoryMode?: boolean;
  readonly saveData?: boolean;
  readonly clientClass?: string;
  readonly targetId?: string;
  readonly maxMemoryMb?: number;
}

const LOW_RAM_TV_CLASSES = new Set(['smart-tv', 'tv']);

/**
 * Pure policy gate determining whether ambient muted hero/card video previews may mount.
 * Returns `false` when reduced motion, low-memory mode, Data Saver, or a low-RAM TV profile is active.
 */
export function canPlayAmbientPreview(input: AmbientPreviewGateInput = {}): boolean {
  if (input.reducedMotion === true) return false;
  if (input.lowMemoryMode === true) return false;
  if (input.saveData === true) return false;
  if (typeof input.maxMemoryMb === 'number' && Number.isFinite(input.maxMemoryMb) && input.maxMemoryMb <= 1024) {
    return false;
  }

  const cls = (input.clientClass ?? '').trim().toLowerCase();
  if (LOW_RAM_TV_CLASSES.has(cls) && input.lowMemoryMode !== false) return false;

  return true;
}

/** Detects browser `prefers-reduced-motion` and `navigator.connection.saveData`, merged with explicit overrides. */
export function detectRuntimeAmbientPreviewGate(
  overrides: AmbientPreviewGateInput = {},
): AmbientPreviewGateInput {
  const reducedMotion =
    overrides.reducedMotion ??
    Boolean(
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );

  let detectedSaveData = false;
  if (typeof navigator !== 'undefined' && navigator) {
    const conn: unknown = Reflect.get(navigator, 'connection');
    if (conn && typeof conn === 'object') {
      detectedSaveData = Boolean(Reflect.get(conn, 'saveData'));
    }
  }

  return Object.freeze({
    reducedMotion,
    lowMemoryMode: overrides.lowMemoryMode,
    saveData: overrides.saveData ?? detectedSaveData,
    clientClass: overrides.clientClass,
    targetId: overrides.targetId,
    maxMemoryMb: overrides.maxMemoryMb,
  });
}

/**
 * Deterministically pauses, strips `src`, flushes media buffers via `load()`, and removes
 * matching `<video>` nodes so ambient previews leak zero decoders or memory.
 */
export function teardownAmbientVideo(
  root: { querySelectorAll?: (selector: string) => Iterable<unknown> } | null | undefined,
  selector = 'video',
): number {
  if (!root || typeof root.querySelectorAll !== 'function') return 0;

  let tornDown = 0;

  for (const node of root.querySelectorAll(selector)) {
    if (!node || typeof node !== 'object') continue;
    const pause: unknown = Reflect.get(node, 'pause');
    const removeAttr: unknown = Reflect.get(node, 'removeAttribute');
    const load: unknown = Reflect.get(node, 'load');
    const remove: unknown = Reflect.get(node, 'remove');

    if (typeof pause === 'function') Reflect.apply(pause, node, []);
    if (typeof removeAttr === 'function') Reflect.apply(removeAttr, node, ['src']);
    if ('src' in node) Reflect.set(node, 'src', '');
    if (typeof load === 'function') Reflect.apply(load, node, []);
    if (typeof remove === 'function') Reflect.apply(remove, node, []);
    tornDown += 1;
  }

  return tornDown;
}
