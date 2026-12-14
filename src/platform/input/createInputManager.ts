import type { EventBus, Unsubscribe } from '../../core/types.ts';
import type { DeviceContext } from '../types.ts';
import { INPUT_ACTIONS, KEYCODE_TO_ACTION, KEY_TO_ACTION, type InputAction } from './constants.ts';
import {
  extractGamepadActions,
  findBestSpatialTarget,
  type DispatchedInputAction,
  type FocusableEntry,
  type GamepadSnapshotLike,
  type KeyEventLike,
} from './spatialAndGamepad.ts';

export type { DispatchedInputAction, KeyEventLike };

const DIRECTIONAL_ACTIONS = new Set<InputAction>([INPUT_ACTIONS.UP, INPUT_ACTIONS.DOWN, INPUT_ACTIONS.LEFT, INPUT_ACTIONS.RIGHT]);

export interface CreateInputManagerOptions {
  eventBus?: EventBus | null;
  deviceContext?: Pick<DeviceContext, 'clientClass'> | null;
  initialMode?: string | null;
}

export interface InputManager {
  getMode(): string;
  getFocusedId(): string | null;
  setMode(nextMode: string): string;
  registerFocusable(id: string, meta?: Partial<FocusableEntry>): Unsubscribe;
  setFocus(id: string): FocusableEntry | null;
  moveSpatial(direction: InputAction): FocusableEntry | null;
  dispatchAction(action: InputAction | null | undefined, source?: string): DispatchedInputAction | null;
  handleKeyEvent(event: KeyEventLike): DispatchedInputAction | null;
  handlePointerActivity(): string;
  handleGamepadSnapshot(
    gamepad: GamepadSnapshotLike | null | undefined,
    previousButtons?: ReadonlyArray<boolean>,
  ): Array<DispatchedInputAction | null>;
  saveFocusState(pageKey: string): void;
  restoreFocusState(pageKey: string): FocusableEntry | null;
}

export function createInputManager({
  eventBus = null,
  deviceContext = null,
  initialMode = null,
}: CreateInputManagerOptions = {}): InputManager {
  let activeMode =
    initialMode ||
    (deviceContext?.clientClass === 'console'
      ? 'gamepad'
      : deviceContext?.clientClass === 'smart-tv'
        ? 'spatial'
        : 'pointer');

  const focusRegistry = new Map<string, FocusableEntry>();
  const savedPageFocus = new Map<string, string>();
  let focusedId: string | null = null;

  function setMode(nextMode: string): string {
    if (activeMode === nextMode) return activeMode;
    const prevMode = activeMode;
    activeMode = nextMode;
    if (eventBus) eventBus.emit('input:mode-change', { mode: activeMode, previous: prevMode });
    return activeMode;
  }

  function registerFocusable(id: string, meta: Partial<FocusableEntry> = {}): Unsubscribe {
    focusRegistry.set(id, { x: 0, y: 0, group: 'default', ...meta, id });
    if (!focusedId) focusedId = id;
    return () => {
      focusRegistry.delete(id);
      if (focusedId === id) focusedId = focusRegistry.keys().next().value ?? null;
    };
  }

  function setFocus(id: string): FocusableEntry | null {
    const entry = focusRegistry.get(id);
    if (!entry) return null;
    const previous = focusedId;
    focusedId = id;
    if (entry.element && typeof entry.element.focus === 'function') entry.element.focus();
    if (eventBus) eventBus.emit('focus:change', { focusedId, previous, group: entry.group });
    return entry;
  }

  function moveSpatial(direction: InputAction): FocusableEntry | null {
    if (!focusedId || !focusRegistry.has(focusedId)) {
      const first = focusRegistry.keys().next().value ?? null;
      return first ? setFocus(first) : null;
    }
    const current = focusRegistry.get(focusedId);
    if (!current) return null;
    const best = findBestSpatialTarget(focusRegistry, current, direction);
    return best ? setFocus(best.id) : current;
  }

  function dispatchAction(
    action: InputAction | null | undefined,
    source = activeMode,
  ): DispatchedInputAction | null {
    if (!action) return null;
    if (DIRECTIONAL_ACTIONS.has(action)) moveSpatial(action);
    if (eventBus) eventBus.emit('input:action', { action, source, focusedId });
    return { action, source, focusedId };
  }

  function handleKeyEvent(event: KeyEventLike): DispatchedInputAction | null {
    const targetTag = ((event?.target as { tagName?: string } | null)?.tagName || '').toUpperCase();
    if ((targetTag === 'INPUT' || targetTag === 'TEXTAREA') && event.key === 'Backspace') return null;
    const action =
      (event.key ? KEY_TO_ACTION[event.key] : undefined) ??
      (event.keyCode !== undefined ? KEYCODE_TO_ACTION[event.keyCode] : undefined);
    if (!action) return null;
    setMode(deviceContext?.clientClass === 'console' ? 'gamepad' : 'spatial');
    return dispatchAction(action, 'keyboard');
  }

  function handleGamepadSnapshot(
    gamepad: GamepadSnapshotLike | null | undefined,
    previousButtons: ReadonlyArray<boolean> = [],
  ): Array<DispatchedInputAction | null> {
    return extractGamepadActions(gamepad, previousButtons).map(({ action, source }) => {
      setMode('gamepad');
      return dispatchAction(action, source);
    });
  }

  return Object.freeze({
    getMode: () => activeMode,
    getFocusedId: () => focusedId,
    setMode,
    registerFocusable,
    setFocus,
    moveSpatial,
    dispatchAction,
    handleKeyEvent,
    handlePointerActivity: () => setMode('pointer'),
    handleGamepadSnapshot,
    saveFocusState(pageKey: string) {
      if (focusedId) savedPageFocus.set(pageKey, focusedId);
    },
    restoreFocusState(pageKey: string) {
      const targetId = savedPageFocus.get(pageKey);
      return targetId && focusRegistry.has(targetId) ? setFocus(targetId) : null;
    },
  });
}
