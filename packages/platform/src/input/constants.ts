/**
 * Canonical input actions normalized across keyboard, Smart TV remotes,
 * spatial D-pad navigation, and standard gamepads.
 */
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
  STOP: 'stop',
  EXIT: 'exit',
  REWIND: 'rewind',
  FAST_FORWARD: 'fast_forward',
  TAB_PREV: 'tab_prev',
  TAB_NEXT: 'tab_next',
  MENU: 'menu',
} as const);

export type InputAction = (typeof INPUT_ACTIONS)[keyof typeof INPUT_ACTIONS];

/**
 * Standard DOM `KeyboardEvent.key` values mapped to normalized input actions.
 */
export const KEY_TO_ACTION: Readonly<Record<string, InputAction>> = Object.freeze({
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
  MediaStop: INPUT_ACTIONS.STOP,
  MediaRewind: INPUT_ACTIONS.REWIND,
  MediaFastForward: INPUT_ACTIONS.FAST_FORWARD,
});

/**
 * Legacy numeric `keyCode` fallback table covering desktop browsers plus
 * Tizen (`10009`, `10252`) and webOS (`461`, `415`, `412`, `417`) remote keys.
 */
export const KEYCODE_TO_ACTION: Readonly<Record<number, InputAction>> = Object.freeze({
  38: INPUT_ACTIONS.UP,
  40: INPUT_ACTIONS.DOWN,
  37: INPUT_ACTIONS.LEFT,
  39: INPUT_ACTIONS.RIGHT,
  13: INPUT_ACTIONS.SELECT,
  27: INPUT_ACTIONS.BACK,
  10009: INPUT_ACTIONS.BACK,
  10182: INPUT_ACTIONS.EXIT,
  461: INPUT_ACTIONS.BACK,
  415: INPUT_ACTIONS.PLAY,
  19: INPUT_ACTIONS.PAUSE,
  413: INPUT_ACTIONS.STOP,
  412: INPUT_ACTIONS.REWIND,
  417: INPUT_ACTIONS.FAST_FORWARD,
  10252: INPUT_ACTIONS.PLAY_PAUSE,
});

export const DEFAULT_GAMEPAD_DEADZONE = 0.65;
export const DEFAULT_GAMEPAD_REPEAT_DELAY_MS = 350;
export const DEFAULT_GAMEPAD_REPEAT_INTERVAL_MS = 150;

/**
 * W3C Standard Gamepad button indices mapped to normalized navigation and media actions.
 */
export const GAMEPAD_BUTTON_TO_ACTION: Readonly<Record<number, InputAction>> = Object.freeze({
  0: INPUT_ACTIONS.SELECT,
  1: INPUT_ACTIONS.BACK,
  4: INPUT_ACTIONS.TAB_PREV,
  5: INPUT_ACTIONS.TAB_NEXT,
  6: INPUT_ACTIONS.REWIND,
  7: INPUT_ACTIONS.FAST_FORWARD,
  9: INPUT_ACTIONS.MENU,
  12: INPUT_ACTIONS.UP,
  13: INPUT_ACTIONS.DOWN,
  14: INPUT_ACTIONS.LEFT,
  15: INPUT_ACTIONS.RIGHT,
});
