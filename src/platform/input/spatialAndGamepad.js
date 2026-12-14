import { GAMEPAD_BUTTON_TO_ACTION, INPUT_ACTIONS } from './constants.js';

export function findBestSpatialTarget(focusRegistry, current, direction) {
  let best = null;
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

export function extractGamepadActions(gamepad, previousButtons = []) {
  const actions = [];
  if (!gamepad || !Array.isArray(gamepad.buttons)) return actions;

  for (let i = 0; i < gamepad.buttons.length; i += 1) {
    const pressed = Boolean(gamepad.buttons[i]?.pressed);
    const wasPressed = Boolean(previousButtons[i]);
    if (pressed && !wasPressed && GAMEPAD_BUTTON_TO_ACTION[i]) {
      actions.push({ action: GAMEPAD_BUTTON_TO_ACTION[i], source: 'gamepad' });
    }
  }

  if (Array.isArray(gamepad.axes) && gamepad.axes.length >= 2) {
    const [ax, ay] = gamepad.axes;
    const deadzone = 0.65;
    if (ax > deadzone) actions.push({ action: INPUT_ACTIONS.RIGHT, source: 'gamepad-axis' });
    else if (ax < -deadzone) actions.push({ action: INPUT_ACTIONS.LEFT, source: 'gamepad-axis' });
    else if (ay > deadzone) actions.push({ action: INPUT_ACTIONS.DOWN, source: 'gamepad-axis' });
    else if (ay < -deadzone) actions.push({ action: INPUT_ACTIONS.UP, source: 'gamepad-axis' });
  }

  return actions;
}
