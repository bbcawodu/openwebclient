import type { EventBus, Unsubscribe } from '@openwebclient/core/types';
import type { DeviceContext } from '../types.ts';
import type { InputAction } from './constants.ts';
import type { GamepadCollectionLike, GamepadPollerOptions } from './gamepadPoller.ts';
import type { GamepadSnapshotLike } from './spatialAndGamepad.ts';

/**
 * Spatial navigation candidate tracked by the focus registry.
 */
export interface FocusableEntry {
  id: string;
  /** Horizontal anchor coordinate in viewport pixels from the left edge. */
  x: number;
  /** Vertical anchor coordinate in viewport pixels from the top edge. */
  y: number;
  group: string;
  disabled?: boolean;
  element?: { focus?: () => void } | null;
  [key: string]: unknown;
}

/**
 * Duck-typed subset of DOM `KeyboardEvent` accepted by `InputManager.handleKeyEvent`
 * so keyboard and Smart TV remote tests run without a live browser DOM.
 */
export interface KeyEventLike {
  key?: string;
  keyCode?: number;
  isComposing?: boolean;
  target?: EventTarget | { tagName?: string; isContentEditable?: boolean } | null;
}

/**
 * Normalized action payload emitted on `input:action` after resolving keyboard,
 * spatial D-pad, or gamepad input against the active focus state.
 */
export interface DispatchedInputAction {
  action: InputAction;
  source: string;
  focusedId: string | null;
}

/**
 * Configuration for creating a unified pointer/spatial/gamepad `InputManager`.
 */
export interface CreateInputManagerOptions {
  eventBus?: EventBus | null;
  deviceContext?: Pick<DeviceContext, 'clientClass'> | null;
  initialMode?: string | null;
  gamepad?: GamepadPollerOptions;
}

/**
 * Unified input coordinator managing active interaction mode, spatial focus
 * registry, per-route focus restoration, and multi-gamepad polling.
 */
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
  pollGamepads(
    gamepads: GamepadCollectionLike | null | undefined,
    nowMs?: number,
  ): Array<DispatchedInputAction | null>;
  resetGamepadState(gamepadIndex?: number): void;
  saveFocusState(pageKey: string): void;
  restoreFocusState(pageKey: string): FocusableEntry | null;
}
