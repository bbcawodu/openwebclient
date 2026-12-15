import {
  DEFAULT_GAMEPAD_DEADZONE,
  DEFAULT_GAMEPAD_REPEAT_DELAY_MS,
  DEFAULT_GAMEPAD_REPEAT_INTERVAL_MS,
  GAMEPAD_BUTTON_TO_ACTION,
  type InputAction,
} from './constants.ts';
import {
  resolveAxisDirection,
  type ExtractedGamepadAction,
  type GamepadSnapshotLike,
} from './spatialAndGamepad.ts';

/**
 * Tuning parameters for analog deadzone gating and directional auto-repeat cadence.
 */
export interface GamepadPollerOptions {
  deadzone?: number;
  repeatDelayMs?: number;
  repeatIntervalMs?: number;
}

export type GamepadCollectionLike =
  | Iterable<GamepadSnapshotLike | null | undefined>
  | ArrayLike<GamepadSnapshotLike | null | undefined>;

/**
 * Stateful multi-controller poller keyed by `gamepad.index` so idle or drifting
 * secondary controllers never clobber an active controller's input stream.
 */
export interface GamepadPoller {
  poll(gamepads: GamepadCollectionLike | null | undefined, nowMs?: number): ExtractedGamepadAction[];
  reset(gamepadIndex?: number): void;
  getTrackedIndices(): number[];
}

interface ControllerState {
  buttons: boolean[];
  axisAction: InputAction | null;
  nextRepeatAtMs: number;
}

function normalizeThreshold(value: number | undefined, fallback: number, min: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min ? value : fallback;
}

/**
 * Creates a multi-gamepad poller that isolates button edge-triggers, analog deadzone
 * gating, and directional repeat timers per `gamepad.index`.
 */
export function createGamepadPoller(options: GamepadPollerOptions = {}): GamepadPoller {
  const deadzone = normalizeThreshold(options.deadzone, DEFAULT_GAMEPAD_DEADZONE, 0);
  const repeatDelayMs = normalizeThreshold(options.repeatDelayMs, DEFAULT_GAMEPAD_REPEAT_DELAY_MS, 0);
  const repeatIntervalMs = normalizeThreshold(options.repeatIntervalMs, DEFAULT_GAMEPAD_REPEAT_INTERVAL_MS, 1);
  const controllers = new Map<number, ControllerState>();

  function poll(
    gamepads: GamepadCollectionLike | null | undefined,
    nowMs = Date.now(),
  ): ExtractedGamepadAction[] {
    const actions: ExtractedGamepadAction[] = [];
    const activeIndices = new Set<number>();

    if (gamepads) {
      const list = Array.from(gamepads);

      for (let slot = 0; slot < list.length; slot += 1) {
        const pad = list[slot];
        if (!pad || pad.connected === false) continue;

        const id = typeof pad.index === 'number' ? pad.index : slot;
        activeIndices.add(id);

        const state = controllers.get(id) ?? { buttons: [], axisAction: null, nextRepeatAtMs: 0 };
        const nextButtons: boolean[] = [];

        if (Array.isArray(pad.buttons)) {
          for (let i = 0; i < pad.buttons.length; i += 1) {
            const pressed = Boolean(pad.buttons[i]?.pressed);
            const mapped = GAMEPAD_BUTTON_TO_ACTION[i];

            nextButtons.push(pressed);

            if (pressed && !state.buttons[i] && mapped) {
              actions.push({ action: mapped, source: 'gamepad', gamepadIndex: id });
            }
          }
        }

        state.buttons = nextButtons;

        const axisAction = resolveAxisDirection(pad.axes, deadzone);

        if (!axisAction) {
          state.axisAction = null;
          state.nextRepeatAtMs = 0;
        } else if (axisAction !== state.axisAction) {
          actions.push({ action: axisAction, source: 'gamepad-axis', gamepadIndex: id });
          state.axisAction = axisAction;
          state.nextRepeatAtMs = nowMs + repeatDelayMs;
        } else if (nowMs >= state.nextRepeatAtMs) {
          actions.push({ action: axisAction, source: 'gamepad-axis', gamepadIndex: id });
          state.nextRepeatAtMs = nowMs + repeatIntervalMs;
        }

        controllers.set(id, state);
      }
    }

    for (const trackedId of controllers.keys()) {
      if (!activeIndices.has(trackedId)) {
        controllers.delete(trackedId);
      }
    }

    return actions;
  }

  function reset(gamepadIndex?: number): void {
    if (gamepadIndex === undefined) {
      controllers.clear();
    } else {
      controllers.delete(gamepadIndex);
    }
  }

  return Object.freeze({
    poll,
    reset,
    getTrackedIndices: () => Array.from(controllers.keys()),
  });
}
