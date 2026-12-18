import type { Unsubscribe } from '@openwebclient/core/types';
import { INPUT_ACTIONS, KEYCODE_TO_ACTION, KEY_TO_ACTION, type InputAction } from './constants.ts';
import { createGamepadPoller, type GamepadCollectionLike } from './gamepadPoller.ts';
import {
  extractGamepadActions,
  findBestSpatialTarget,
  type GamepadSnapshotLike,
} from './spatialAndGamepad.ts';
import type {
  CreateInputManagerOptions,
  DispatchedInputAction,
  FocusableEntry,
  InputManager,
  KeyEventLike,
} from './types.ts';

export type { CreateInputManagerOptions, DispatchedInputAction, InputManager, KeyEventLike };

const DIRECTIONAL_ACTIONS = new Set<InputAction>([INPUT_ACTIONS.UP, INPUT_ACTIONS.DOWN, INPUT_ACTIONS.LEFT, INPUT_ACTIONS.RIGHT]);

export function createInputManager({
  eventBus = null,
  deviceContext = null,
  initialMode = null,
  gamepad: gamepadOptions,
}: CreateInputManagerOptions = {}): InputManager {
  let activeMode =
    initialMode ||
    (deviceContext?.clientClass === 'console' ? 'gamepad' : deviceContext?.clientClass === 'smart-tv' ? 'spatial' : 'pointer');
  let focusedId: string | null = null;

  const focusRegistry = new Map<string, FocusableEntry>();
  const savedPageFocus = new Map<string, string>();
  const gamepadPoller = createGamepadPoller(gamepadOptions);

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
    if (event?.isComposing) return null;
    const ev = event as KeyEventLike & { composedPath?: () => ReadonlyArray<unknown> };
    const target = (ev.composedPath?.()[0] ?? event?.target) as { tagName?: string; isContentEditable?: boolean } | null | undefined;
    const targetTag = (target?.tagName || '').toUpperCase();
    const isTextInput = targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT' || Boolean(target?.isContentEditable);

    const action =
      (event.key ? KEY_TO_ACTION[event.key] : undefined) ??
      (event.keyCode !== undefined ? KEYCODE_TO_ACTION[event.keyCode] : undefined);
    if (!action) return null;

    const isExplicitEscape = event.key === 'Escape' || event.keyCode === 27 || event.keyCode === 10009 || event.keyCode === 461;
    if (isTextInput && !isExplicitEscape) return null;

    setMode(deviceContext?.clientClass === 'console' ? 'gamepad' : 'spatial');
    return dispatchAction(action, 'keyboard');
  }

  function handleGamepadSnapshot(
    gamepad: GamepadSnapshotLike | null | undefined,
    previousButtons: ReadonlyArray<boolean> = [],
  ): Array<DispatchedInputAction | null> {
    const extractOpts = gamepadOptions?.deadzone !== undefined ? { deadzone: gamepadOptions.deadzone } : undefined;

    return extractGamepadActions(gamepad, previousButtons, extractOpts).map(({ action, source }) => {
      setMode('gamepad');
      return dispatchAction(action, source);
    });
  }

  function pollGamepads(
    gamepads: GamepadCollectionLike | null | undefined,
    nowMs?: number,
  ): Array<DispatchedInputAction | null> {
    return gamepadPoller.poll(gamepads, nowMs).map(({ action, source }) => {
      setMode('gamepad');
      return dispatchAction(action, source);
    });
  }

  return Object.freeze({
    getMode: () => activeMode, getFocusedId: () => focusedId,
    setMode, registerFocusable, setFocus, moveSpatial, dispatchAction, handleKeyEvent,
    handlePointerActivity: () => setMode('pointer'),
    handleGamepadSnapshot, pollGamepads,
    resetGamepadState: (gamepadIndex?: number) => gamepadPoller.reset(gamepadIndex),
    saveFocusState(pageKey: string) { if (focusedId) savedPageFocus.set(pageKey, focusedId); },
    restoreFocusState(pageKey: string) {
      const targetId = savedPageFocus.get(pageKey);
      return targetId && focusRegistry.has(targetId) ? setFocus(targetId) : null;
    },
  });
}
