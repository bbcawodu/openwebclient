import type { EventBus } from '@openwebclient/core/types';

/** Live Magic Remote pointer, rail helper-arrow, and on-screen keyboard visibility state. */
export interface LgSystemUiState {
  pointerActive: boolean;
  helperArrowsVisible: boolean;
  keyboardOpen: boolean;
}

/** Lifecycle handle for subscribing to LG webOS pointer and system-keyboard events. */
export interface LgSystemUiBridge {
  getState(): LgSystemUiState;
  start(): () => void;
  stop(): void;
  setHelperArrowsVisible(visible: boolean): void;
}

/**
 * LG webOS Magic Remote pointer & System UI (`cursorStateChange` + `keyboardStateChange`)
 * bridge with automatic helper-arrow visibility control for leanback rails.
 */
export function createLgSystemUiBridge(options: {
  eventBus?: EventBus | null;
  documentTarget?: {
    addEventListener?(type: string, fn: (ev: { detail?: Record<string, unknown> }) => void): void;
    removeEventListener?(type: string, fn: (ev: { detail?: Record<string, unknown> }) => void): void;
  } | null;
} = {}): LgSystemUiBridge {
  const { eventBus = null, documentTarget } = options;
  const doc = documentTarget ?? (typeof document !== 'undefined' ? (document as unknown as NonNullable<typeof documentTarget>) : null);

  let state: LgSystemUiState = {
    pointerActive: false,
    helperArrowsVisible: false,
    keyboardOpen: false,
  };
  let cleanup: (() => void) | null = null;

  function update(patch: Partial<LgSystemUiState>): void {
    state = { ...state, ...patch };
    eventBus?.emit('platform:lg-system-ui', { ...state });
  }

  function stop(): void {
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
  }

  function start(): () => void {
    stop();

    const onCursor = (ev: { detail?: Record<string, unknown> }): void => {
      const visible = Boolean(ev?.detail?.['visibility']);
      update({ pointerActive: visible, helperArrowsVisible: visible });
    };
    const onKeyboard = (ev: { detail?: Record<string, unknown> }): void => {
      update({ keyboardOpen: Boolean(ev?.detail?.['visibility']) });
    };

    doc?.addEventListener?.('cursorStateChange', onCursor);
    doc?.addEventListener?.('keyboardStateChange', onKeyboard);
    cleanup = () => {
      doc?.removeEventListener?.('cursorStateChange', onCursor);
      doc?.removeEventListener?.('keyboardStateChange', onKeyboard);
    };

    return stop;
  }

  return Object.freeze({
    getState: () => ({ ...state }),
    start,
    stop,
    setHelperArrowsVisible(visible: boolean) {
      update({ helperArrowsVisible: Boolean(visible) });
    },
  });
}
