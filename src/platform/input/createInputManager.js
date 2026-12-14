import {
  INPUT_ACTIONS,
  KEYCODE_TO_ACTION,
  KEY_TO_ACTION,
} from './constants.js';
import {
  extractGamepadActions,
  findBestSpatialTarget,
} from './spatialAndGamepad.js';

const DIRECTIONAL_ACTIONS = new Set([
  INPUT_ACTIONS.UP,
  INPUT_ACTIONS.DOWN,
  INPUT_ACTIONS.LEFT,
  INPUT_ACTIONS.RIGHT,
]);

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
    if (!focusedId) focusedId = id;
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
    const best = findBestSpatialTarget(focusRegistry, current, direction);
    return best ? setFocus(best.id) : current;
  }

  function dispatchAction(action, source = activeMode) {
    if (!action) return null;
    if (DIRECTIONAL_ACTIONS.has(action)) {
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
    const extracted = extractGamepadActions(gamepad, previousButtons);
    return extracted.map(({ action, source }) => {
      setMode('gamepad');
      return dispatchAction(action, source);
    });
  }

  function saveFocusState(pageKey) {
    if (focusedId) savedPageFocus.set(pageKey, focusedId);
  }

  function restoreFocusState(pageKey) {
    const targetId = savedPageFocus.get(pageKey);
    return targetId && focusRegistry.has(targetId) ? setFocus(targetId) : null;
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
