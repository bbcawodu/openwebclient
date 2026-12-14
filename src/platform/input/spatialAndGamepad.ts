import {
  GAMEPAD_BUTTON_TO_ACTION,
  INPUT_ACTIONS,
  type InputAction,
} from './constants.ts';

export interface KeyEventLike {
  key?: string;
  keyCode?: number;
  target?: EventTarget | { tagName?: string } | null;
}

export interface DispatchedInputAction {
  action: InputAction;
  source: string;
  focusedId: string | null;
}

export interface FocusableEntry {
  id: string;
  x: number;
  y: number;
  group: string;
  disabled?: boolean;
  element?: { focus?: () => void } | null;
  [key: string]: unknown;
}

export interface GamepadSnapshotLike {
  buttons?: ReadonlyArray<{ pressed?: boolean } | null | undefined>;
  axes?: ReadonlyArray<number>;
}

export interface ExtractedGamepadAction {
  action: InputAction;
  source: 'gamepad' | 'gamepad-axis';
}

export function findBestSpatialTarget(
  focusRegistry: ReadonlyMap<string, FocusableEntry>,
  current: FocusableEntry,
  direction: InputAction,
): FocusableEntry | null {
  let best: FocusableEntry | null = null;
  let bestScore = Infinity;

  for (const candidate of focusRegistry.values()) {
    if (candidate.id === current.id || candidate.disabled) continue;
    const dx = candidate.x - current.x;
    const dy = candidate.y - current.y;

    let primary = 0;
    let orthogonal = 0;
    if (direction === INPUT_ACTIONS.RIGHT && dx > 0) {
      primary = dx;
      orthogonal = Math.abs(dy);
    } else if (direction === INPUT_ACTIONS.LEFT && dx < 0) {
      primary = -dx;
      orthogonal = Math.abs(dy);
    } else if (direction === INPUT_ACTIONS.DOWN && dy > 0) {
      primary = dy;
      orthogonal = Math.abs(dx);
    } else if (direction === INPUT_ACTIONS.UP && dy < 0) {
      primary = -dy;
      orthogonal = Math.abs(dx);
    } else {
      continue;
    }

    const score = primary + orthogonal * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
}

export function extractGamepadActions(
  gamepad: GamepadSnapshotLike | null | undefined,
  previousButtons: ReadonlyArray<boolean> = [],
): ExtractedGamepadAction[] {
  const actions: ExtractedGamepadAction[] = [];
  if (!gamepad || !Array.isArray(gamepad.buttons)) return actions;

  for (let i = 0; i < gamepad.buttons.length; i += 1) {
    const pressed = Boolean(gamepad.buttons[i]?.pressed);
    const wasPressed = Boolean(previousButtons[i]);
    const mapped = GAMEPAD_BUTTON_TO_ACTION[i];
    if (pressed && !wasPressed && mapped) {
      actions.push({ action: mapped, source: 'gamepad' });
    }
  }

  if (Array.isArray(gamepad.axes) && gamepad.axes.length >= 2) {
    const ax = gamepad.axes[0] ?? 0;
    const ay = gamepad.axes[1] ?? 0;
    const deadzone = 0.65;
    if (ax > deadzone) actions.push({ action: INPUT_ACTIONS.RIGHT, source: 'gamepad-axis' });
    else if (ax < -deadzone) actions.push({ action: INPUT_ACTIONS.LEFT, source: 'gamepad-axis' });
    else if (ay > deadzone) actions.push({ action: INPUT_ACTIONS.DOWN, source: 'gamepad-axis' });
    else if (ay < -deadzone) actions.push({ action: INPUT_ACTIONS.UP, source: 'gamepad-axis' });
  }

  return actions;
}
