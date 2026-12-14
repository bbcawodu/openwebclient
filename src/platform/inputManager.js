export const INPUT_ACTIONS = Object.freeze({
  UP: 'up',
  DOWN: 'down',
  LEFT: 'left',
  RIGHT: 'right',
  SELECT: 'select',
  BACK: 'back',
  PLAY: 'play',
  PAUSE: 'pause',
  PLAY_PAUSE: 'play_pause',
  REWIND: 'rewind',
  FAST_FORWARD: 'fast_forward',
  TAB_PREV: 'tab_prev',
  TAB_NEXT: 'tab_next',
  MENU: 'menu',
});

const KEY_TO_ACTION = {
  ArrowUp: INPUT_ACTIONS.UP,
  ArrowDown: INPUT_ACTIONS.DOWN,
  ArrowLeft: INPUT_ACTIONS.LEFT,
  ArrowRight: INPUT_ACTIONS.RIGHT,
  Enter: INPUT_ACTIONS.SELECT,
  Escape: INPUT_ACTIONS.BACK,
  Backspace: INPUT_ACTIONS.BACK,
  MediaPlay: INPUT_ACTIONS.PLAY,
  MediaPause: INPUT_ACTIONS.PAUSE,
  MediaPlayPause: INPUT_ACTIONS.PLAY_PAUSE,
  MediaRewind: INPUT_ACTIONS.REWIND,
  MediaFastForward: INPUT_ACTIONS.FAST_FORWARD,
};

const KEYCODE_TO_ACTION = {
  38: INPUT_ACTIONS.UP,
  40: INPUT_ACTIONS.DOWN,
  37: INPUT_ACTIONS.LEFT,
  39: INPUT_ACTIONS.RIGHT,
  13: INPUT_ACTIONS.SELECT,
  27: INPUT_ACTIONS.BACK,
  10009: INPUT_ACTIONS.BACK, // Samsung Tizen Return
  461: INPUT_ACTIONS.BACK, // LG webOS / VIDAA Back
  415: INPUT_ACTIONS.PLAY,
  19: INPUT_ACTIONS.PAUSE,
  412: INPUT_ACTIONS.REWIND,
  417: INPUT_ACTIONS.FAST_FORWARD,
  10252: INPUT_ACTIONS.PLAY_PAUSE,
};

const GAMEPAD_BUTTON_TO_ACTION = {
  0: INPUT_ACTIONS.SELECT, // A / Cross
  1: INPUT_ACTIONS.BACK, // B / Circle
  4: INPUT_ACTIONS.TAB_PREV, // LB / L1
  5: INPUT_ACTIONS.TAB_NEXT, // RB / R1
  6: INPUT_ACTIONS.REWIND, // LT / L2
  7: INPUT_ACTIONS.FAST_FORWARD, // RT / R2
  9: INPUT_ACTIONS.MENU, // Start / Options
  12: INPUT_ACTIONS.UP, // D-pad Up
  13: INPUT_ACTIONS.DOWN, // D-pad Down
  14: INPUT_ACTIONS.LEFT, // D-pad Left
  15: INPUT_ACTIONS.RIGHT, // D-pad Right
};

/**
 * Unified input & spatial navigation controller across:
 * - Desktop & Mobile Browsers (mouse/pointer, touch, keyboard)
 * - Smart TVs (remote LRUD, media transport keys, OEM back keycodes)
 * - Game Consoles (W3C Gamepad API buttons + analog stick + overscan focus)
 */
export function createInputManager({
  eventBus = null,
  deviceContext = null,
  initialMode = null,
} = {}) {
  let activeMode =
    initialMode ||
    (deviceContext?.clientClass === 'console'
      ? 'gamepad'
      : deviceContext?.clientClass === 'smart-tv'
        ? 'spatial'
        : 'pointer');

  const focusRegistry = new Map();
  const savedPageFocus = new Map();
  let focusedId = null;

  function setMode(nextMode) {
    if (activeMode === nextMode) return activeMode;
    const prevMode = activeMode;
    activeMode = nextMode;
    if (eventBus) {
      eventBus.emit('input:mode-change', { mode: activeMode, previous: prevMode });
    }
    return activeMode;
  }

  function registerFocusable(id, meta) {
    focusRegistry.set(id, { id, x: 0, y: 0, group: 'default', ...meta });
    if (!focusedId) {
      focusedId = id;
    }
    return () => {
      focusRegistry.delete(id);
      if (focusedId === id) {
        focusedId = focusRegistry.keys().next().value ?? null;
      }
    };
  }

  function setFocus(id) {
    if (!focusRegistry.has(id)) return null;
    const previous = focusedId;
    focusedId = id;
    const entry = focusRegistry.get(id);
    if (entry?.element && typeof entry.element.focus === 'function') {
      entry.element.focus();
    }
    if (eventBus) {
      eventBus.emit('focus:change', { focusedId, previous, group: entry.group });
    }
    return entry;
  }

  function moveSpatial(direction) {
    if (!focusedId || !focusRegistry.has(focusedId)) {
      const first = focusRegistry.keys().next().value ?? null;
      return first ? setFocus(first) : null;
    }

    const current = focusRegistry.get(focusedId);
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

    return best ? setFocus(best.id) : current;
  }

  function dispatchAction(action, source = activeMode) {
    if (!action) return null;
    if (
      action === INPUT_ACTIONS.UP ||
      action === INPUT_ACTIONS.DOWN ||
      action === INPUT_ACTIONS.LEFT ||
      action === INPUT_ACTIONS.RIGHT
    ) {
      moveSpatial(action);
    }
    if (eventBus) {
      eventBus.emit('input:action', { action, source, focusedId });
    }
    return { action, source, focusedId };
  }

  function handleKeyEvent(event) {
    const targetTag = event?.target?.tagName?.toUpperCase?.() || '';
    const isTextInput = targetTag === 'INPUT' || targetTag === 'TEXTAREA';
    if (isTextInput && event.key === 'Backspace') return null;

    const action = KEY_TO_ACTION[event.key] || KEYCODE_TO_ACTION[event.keyCode];
    if (!action) return null;

    setMode(deviceContext?.clientClass === 'console' ? 'gamepad' : 'spatial');
    return dispatchAction(action, 'keyboard');
  }

  function handlePointerActivity() {
    return setMode('pointer');
  }

  function handleGamepadSnapshot(gamepad, previousButtons = []) {
    const actions = [];
    if (!gamepad || !Array.isArray(gamepad.buttons)) return actions;

    for (let i = 0; i < gamepad.buttons.length; i += 1) {
      const pressed = Boolean(gamepad.buttons[i]?.pressed);
      const wasPressed = Boolean(previousButtons[i]);
      if (pressed && !wasPressed && GAMEPAD_BUTTON_TO_ACTION[i]) {
        setMode('gamepad');
        actions.push(dispatchAction(GAMEPAD_BUTTON_TO_ACTION[i], 'gamepad'));
      }
    }

    if (Array.isArray(gamepad.axes) && gamepad.axes.length >= 2) {
      const [ax, ay] = gamepad.axes;
      const deadzone = 0.65;
      if (ax > deadzone) {
        setMode('gamepad');
        actions.push(dispatchAction(INPUT_ACTIONS.RIGHT, 'gamepad-axis'));
      } else if (ax < -deadzone) {
        setMode('gamepad');
        actions.push(dispatchAction(INPUT_ACTIONS.LEFT, 'gamepad-axis'));
      } else if (ay > deadzone) {
        setMode('gamepad');
        actions.push(dispatchAction(INPUT_ACTIONS.DOWN, 'gamepad-axis'));
      } else if (ay < -deadzone) {
        setMode('gamepad');
        actions.push(dispatchAction(INPUT_ACTIONS.UP, 'gamepad-axis'));
      }
    }
    return actions;
  }

  function saveFocusState(pageKey) {
    if (focusedId) savedPageFocus.set(pageKey, focusedId);
  }

  function restoreFocusState(pageKey) {
    const targetId = savedPageFocus.get(pageKey);
    if (targetId && focusRegistry.has(targetId)) {
      return setFocus(targetId);
    }
    return null;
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
    handlePointerActivity,
    handleGamepadSnapshot,
    saveFocusState,
    restoreFocusState,
  });
}
