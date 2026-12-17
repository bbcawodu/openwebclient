import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  CLIENT_CLASSES,
  INPUT_ACTIONS,
  PLATFORM_PROFILES,
  computeVirtualWindow,
  createDeviceContext,
  createEventBus,
  createInputManager,
  createSpatialDomNavigator,
  detectTargetPlatform,
  findNearestRectInDirection,
} from '../dist-lib/index.js';

describe('Platform & Spatial Navigation Integration Suite', () => {
  it('DeviceContext covers all 14 client targets across Browser, Smart TV, and Console classes', () => {
  const ids = Object.keys(PLATFORM_PROFILES);
  assert.equal(ids.length, 14);

  assert.equal(detectTargetPlatform({ userAgent: 'Mozilla/5.0 (SMART-TV; Tizen 6.0)' }), 'tizen');
  assert.equal(detectTargetPlatform({ userAgent: 'Web0S; Linux/SmartTV' }), 'webos');
  assert.equal(detectTargetPlatform({ userAgent: 'Hisense VIDAA' }), 'vidaa');
  assert.equal(detectTargetPlatform({ userAgent: 'VIZIO SmartCast' }), 'vizio');
  assert.equal(detectTargetPlatform({ userAgent: 'TitanOS TV' }), 'titanos');
  assert.equal(detectTargetPlatform({ userAgent: 'PlayStation 5' }), 'playstation');
  assert.equal(detectTargetPlatform({ userAgent: 'Xbox Series X' }), 'xbox');
  assert.equal(detectTargetPlatform({ userAgent: 'iPhone Mobile Safari' }), 'mobile-web');
  assert.equal(detectTargetPlatform({ userAgent: 'Macintosh Chrome' }), 'desktop-web');

  const packagedTizen = createDeviceContext({
    targetId: 'tizen',
    runtimeGlobal: { location: { protocol: 'file:', pathname: '/opt/usr/apps/tv/index.html' } },
  });
  assert.equal(packagedTizen.clientClass, CLIENT_CLASSES.SMART_TV);
  assert.equal(packagedTizen.packagedRuntime, true);
  assert.equal(packagedTizen.playbackProfile.lowMemoryMode, true);
  assert.equal(packagedTizen.requiresVirtualKeyboard, true);
});

  it('InputManager handles TV remote keycodes, text-input Backspace guard, pointer switch, and W3C Gamepad polling', () => {
  const bus = createEventBus();
  const psCtx = createDeviceContext({ targetId: 'playstation' });
  const input = createInputManager({ eventBus: bus, deviceContext: psCtx });

  input.registerFocusable('n1', { x: 0, y: 0 });
  input.registerFocusable('n2', { x: 200, y: 0 });
  input.registerFocusable('n3', { x: 200, y: 120 });

  // Text input preserves Backspace instead of triggering app BACK navigation
  assert.equal(input.handleKeyEvent({ key: 'Backspace', target: { tagName: 'INPUT' } }), null);

  // OEM Smart TV remote keycodes
  assert.equal(input.handleKeyEvent({ key: '', keyCode: 10009 })?.action, INPUT_ACTIONS.BACK);
  assert.equal(input.handleKeyEvent({ key: '', keyCode: 461 })?.action, INPUT_ACTIONS.BACK);
  assert.equal(input.handleKeyEvent({ key: '', keyCode: 415 })?.action, INPUT_ACTIONS.PLAY);
  assert.equal(input.handleKeyEvent({ key: '', keyCode: 19 })?.action, INPUT_ACTIONS.PAUSE);

  // W3C Gamepad D-pad Right + held-button deduplication
  const padRight = {
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === 15 })),
    axes: [0, 0],
  };
  assert.equal(input.handleGamepadSnapshot(padRight, [])[0]?.action, INPUT_ACTIONS.RIGHT);
  assert.equal(input.getFocusedId(), 'n2');
  // Holding button down on next poll frame must not re-fire
  const prevPressed = Array.from({ length: 16 }, (_, i) => i === 15);
  assert.equal(input.handleGamepadSnapshot(padRight, prevPressed).length, 0);

  // Analog stick Down past deadzone
  const padStickDown = { buttons: [], axes: [0, 0.85] };
  assert.equal(input.handleGamepadSnapshot(padStickDown)[0]?.action, INPUT_ACTIONS.DOWN);
  assert.equal(input.getFocusedId(), 'n3');

  // Focus save/restore across route transitions
  input.saveFocusState('browse');
  input.setFocus('n1');
  input.restoreFocusState('browse');
  assert.equal(input.getFocusedId(), 'n3');

  // Multi-gamepad polling isolates per-index state and throttles held analog repeat
  const padA = { index: 0, connected: true, buttons: [], axes: [-0.9, 0] };
  const padBDrift = { index: 1, connected: true, buttons: [], axes: [0.2, -0.2] };
  assert.equal(input.pollGamepads([padA, padBDrift], 500)[0]?.action, INPUT_ACTIONS.LEFT);
  assert.equal(input.getFocusedId(), 'n1');
  assert.equal(input.pollGamepads([padA, padBDrift], 600).length, 0);
  assert.equal(input.pollGamepads([padA, padBDrift], 900)[0]?.action, INPUT_ACTIONS.LEFT);
  input.resetGamepadState();

  // Pointer switch for desktop/mobile
  input.handlePointerActivity();
  assert.equal(input.getMode(), 'pointer');
});

  it('SpatialDomNavigator measures bounding rects, traps focus inside modals, and scrolls focused items into view', () => {
  interface MockSpatialRect {
    left: number;
    top: number;
    width: number;
    height: number;
  }
  interface MockSpatialEl {
    id: string;
    matches: () => boolean;
    getBoundingClientRect: () => MockSpatialRect;
    focus: () => void;
    scrollIntoView: () => void;
  }
  const focusedHistory: MockSpatialEl[] = [];
  const scrolledHistory: MockSpatialEl[] = [];
  const makeEl = (id: string, rect: MockSpatialRect): MockSpatialEl => {
    const el: MockSpatialEl = {
      id,
      matches: () => true,
      getBoundingClientRect: () => rect,
      focus() {
        focusedHistory.push(el);
      },
      scrollIntoView() {
        scrolledHistory.push(el);
      },
    };
    return el;
  };

  const e1 = makeEl('card-1', { left: 0, top: 0, width: 100, height: 80 });
  const e2 = makeEl('card-2', { left: 120, top: 0, width: 100, height: 80 });
  const e3 = makeEl('card-3', { left: 0, top: 120, width: 100, height: 80 });
  const modalBtn = makeEl('modal-confirm', { left: 400, top: 200, width: 100, height: 40 });

  const bestRight = findNearestRectInDirection(
    e1.getBoundingClientRect(),
    [
      { element: e2, rect: e2.getBoundingClientRect() },
      { element: e3, rect: e3.getBoundingClientRect() },
    ],
    'right',
  );
  assert.ok(bestRight);
  assert.equal(Reflect.get(bestRight.element, 'id'), 'card-2');

  const root = { querySelectorAll: () => [e1, e2, e3] };
  const modal = { querySelectorAll: () => [modalBtn] };
  const nav = createSpatialDomNavigator({ rootContainer: root });

  const firstMove = nav.move('right');
  assert.ok(firstMove);
  assert.equal(Reflect.get(firstMove, 'id'), 'card-1'); // Initial focus
  const secondMove = nav.move('right');
  assert.ok(secondMove);
  assert.equal(Reflect.get(secondMove, 'id'), 'card-2');
  assert.equal(scrolledHistory.at(-1)?.id, 'card-2');

  // Focus trap restricts navigation strictly to modal
  nav.setFocusTrap(modal);
  const modalMove = nav.move('down');
  assert.ok(modalMove);
  assert.equal(Reflect.get(modalMove, 'id'), 'modal-confirm');
  assert.equal(focusedHistory.at(-1)?.id, 'modal-confirm');
});

  it('TVRecycler virtual window keeps mounted DOM count tiny for 10,000-item catalogs', () => {
  const empty = computeVirtualWindow({ totalItems: 0 });
  assert.equal(empty.visibleCount, 0);

  const startWin = computeVirtualWindow({
    totalItems: 10000,
    itemSize: 200,
    viewportSize: 1000,
    scrollOffset: 0,
    overscan: 2,
  });
  assert.equal(startWin.startIndex, 0);
  assert.equal(startWin.endIndex, 7);
  assert.equal(startWin.visibleCount, 8);
  assert.equal(startWin.totalWidthPx, 2_000_000);

  const midWin = computeVirtualWindow({
    totalItems: 10000,
    itemSize: 200,
    viewportSize: 1000,
    scrollOffset: 50000, // item 250
    overscan: 2,
  });
  assert.equal(midWin.startIndex, 248);
  assert.equal(midWin.endIndex, 257);
  assert.equal(midWin.visibleCount, 10);
  assert.equal(midWin.offsetPx, 248 * 200);
});

});
