import type { EventBus, Unsubscribe } from '../../core/types.ts';
import type { DeviceContext } from '../types.ts';
import type { InputAction } from './constants.ts';
import type { GamepadCollectionLike, GamepadPollerOptions } from './gamepadPoller.ts';
import type {
  DispatchedInputAction,
  FocusableEntry,
  GamepadSnapshotLike,
  KeyEventLike,
} from './spatialAndGamepad.ts';

export interface CreateInputManagerOptions {
  eventBus?: EventBus | null;
  deviceContext?: Pick<DeviceContext, 'clientClass'> | null;
  initialMode?: string | null;
  gamepad?: GamepadPollerOptions;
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
  pollGamepads(
    gamepads: GamepadCollectionLike | null | undefined,
    nowMs?: number,
  ): Array<DispatchedInputAction | null>;
  resetGamepadState(gamepadIndex?: number): void;
  saveFocusState(pageKey: string): void;
  restoreFocusState(pageKey: string): FocusableEntry | null;
}
