import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import {
  createGamepadPoller,
  createInputManager,
  extractGamepadActions,
  INPUT_ACTIONS,
  resolveAxisDirection,
} from '@openwebclient/platform/input/index';
import {
  collectFocusableElements,
  createSpatialDomNavigator,
  findNearestRectInDirection,
  type SpatialRectLike,
} from '@openwebclient/platform/spatialDomNavigator';

describe('createInputManager', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let sut: ReturnType<typeof createInputManager>;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createInputManager({
      eventBus,
      deviceContext: { clientClass: 'smart-tv' },
    });
  });

  it('maps TV remote keycodes and respects Backspace inside text inputs', () => {
    const actions: unknown[] = [];
    eventBus.on('input:action', (ev) => {
      if (ev && typeof ev === 'object' && 'action' in ev) {
        actions.push(ev.action);
      }
    });

    assert.equal(sut.handleKeyEvent({ keyCode: 10009 })?.action, INPUT_ACTIONS.BACK);
    assert.equal(
      sut.handleKeyEvent({ key: 'Backspace', target: { tagName: 'INPUT' } }),
      null,
    );
    assert.equal(sut.handleKeyEvent({ key: 'ArrowRight' })?.action, INPUT_ACTIONS.RIGHT);
    assert.deepEqual(actions, [INPUT_ACTIONS.BACK, INPUT_ACTIONS.RIGHT]);
  });

  it('navigates spatial focus registry and restores saved page focus', () => {
    sut.registerFocusable('btn-1', { x: 0, y: 0 });
    sut.registerFocusable('btn-2', { x: 200, y: 0 });

    sut.setFocus('btn-1');
    sut.moveSpatial(INPUT_ACTIONS.RIGHT);
    assert.equal(sut.getFocusedId(), 'btn-2');

    sut.saveFocusState('home');
    sut.setFocus('btn-1');
    sut.restoreFocusState('home');
    assert.equal(sut.getFocusedId(), 'btn-2');
  });

  it('switches input mode on pointer activity and gamepad edge triggers', () => {
    sut.handlePointerActivity();
    assert.equal(sut.getMode(), 'pointer');

    const pressed = Array.from({ length: 16 }, (_, idx) => ({ pressed: idx === 15 }));
    const results = sut.handleGamepadSnapshot({ buttons: pressed, axes: [0, 0] }, []);
    assert.equal(sut.getMode(), 'gamepad');
    assert.equal(results[0]?.action, INPUT_ACTIONS.RIGHT);
  });

  it('applies configurable deadzone and dominant-axis resolution', () => {
    assert.equal(resolveAxisDirection([0.4, 0.3], 0.5), null);
    assert.equal(resolveAxisDirection([0.66, 0.95], 0.65), INPUT_ACTIONS.DOWN);
    assert.equal(resolveAxisDirection([-0.8, 0.7], 0.65), INPUT_ACTIONS.LEFT);

    const sensitive = createInputManager({ eventBus, gamepad: { deadzone: 0.35 } });
    assert.equal(sensitive.handleGamepadSnapshot({ buttons: [], axes: [0.4, 0] })[0]?.action, INPUT_ACTIONS.RIGHT);
    assert.equal(extractGamepadActions({ buttons: [], axes: [0.4, 0] }, [], { deadzone: 0.5 }).length, 0);
  });

  it('isolates multiple gamepads per index and throttles held analog axis repeats', () => {
    const manager = createInputManager({
      eventBus,
      gamepad: { deadzone: 0.65, repeatDelayMs: 350, repeatIntervalMs: 150 },
    });
    manager.registerFocusable('n1', { x: 0, y: 0 });
    manager.registerFocusable('n2', { x: 100, y: 0 });
    manager.registerFocusable('n3', { x: 200, y: 0 });
    manager.setFocus('n1');

    const pad0Right = { index: 0, connected: true, buttons: [], axes: [0.9, 0] };
    const pad1Drift = { index: 1, connected: true, buttons: [], axes: [-0.25, 0.3] };

    // Frame 0: pad 0 moves right; pad 1 drift is inside deadzone and never clobbers pad 0
    assert.deepEqual(
      manager.pollGamepads([pad0Right, pad1Drift], 1000).map((r) => r?.action),
      [INPUT_ACTIONS.RIGHT],
    );
    assert.equal(manager.getFocusedId(), 'n2');

    // Frame 1 (t=1200ms < 1350ms delay): held stick on pad 0 does not spam even while pad 1 rests
    assert.equal(manager.pollGamepads([pad0Right, pad1Drift], 1200).length, 0);

    // Frame 2 (t=1350ms): initial repeat fires
    assert.deepEqual(
      manager.pollGamepads([pad0Right, pad1Drift], 1350).map((r) => r?.action),
      [INPUT_ACTIONS.RIGHT],
    );
    assert.equal(manager.getFocusedId(), 'n3');

    // Frame 3 (t=1450ms < 1500ms interval): throttled; pad 1 presses SELECT independently
    const pad1Select = {
      index: 1,
      connected: true,
      buttons: [{ pressed: true }],
      axes: [0, 0],
    };
    assert.deepEqual(
      manager.pollGamepads([pad0Right, pad1Select], 1450).map((r) => r?.action),
      [INPUT_ACTIONS.SELECT],
    );

    // Frame 4 (t=1500ms): pad 0 repeats RIGHT; pad 1 SELECT stays edge-triggered (no re-fire)
    assert.deepEqual(
      manager.pollGamepads([pad0Right, pad1Select], 1500).map((r) => r?.action),
      [INPUT_ACTIONS.RIGHT],
    );

    // Releasing stick resets repeat gate immediately; next tilt fires right away
    assert.equal(manager.pollGamepads([{ index: 0, connected: true, buttons: [], axes: [0, 0] }], 1520).length, 0);
    assert.deepEqual(
      manager.pollGamepads([pad0Right], 1530).map((r) => r?.action),
      [INPUT_ACTIONS.RIGHT],
    );
  });

  it('prunes disconnected gamepad state and supports manual reset', () => {
    const poller = createGamepadPoller({ deadzone: 0.6 });
    const pad0 = { index: 0, connected: true, buttons: [{ pressed: true }], axes: [0, 0] };
    const pad2 = { index: 2, connected: true, buttons: [{ pressed: true }], axes: [0, 0] };

    assert.equal(poller.poll([pad0, null, pad2], 100).length, 2);
    assert.deepEqual(poller.getTrackedIndices(), [0, 2]);

    // Disconnect pad 2: tracked state is pruned so reconnecting re-triggers cleanly
    assert.equal(poller.poll([pad0, null, { ...pad2, connected: false }], 120).length, 0);
    assert.deepEqual(poller.getTrackedIndices(), [0]);

    const reconnected = poller.poll([pad0, null, pad2], 140);
    assert.equal(reconnected.length, 1);
    assert.equal(reconnected[0]?.gamepadIndex, 2);

    poller.reset();
    assert.deepEqual(poller.getTrackedIndices(), []);
  });
});

describe('createSpatialDomNavigator', () => {
  function makeMockNode(id: string, rect: SpatialRectLike) {
    let focused = false;
    let scrolled = false;
    return {
      id,
      matches: () => true,
      getBoundingClientRect: () => rect,
      focus: () => {
        focused = true;
      },
      scrollIntoView: () => {
        scrolled = true;
      },
      isFocused: () => focused,
      isScrolled: () => scrolled,
    };
  }

  it('collects focusables, picks nearest directional neighbor, and traps focus inside modals', () => {
    const left = makeMockNode('left', { left: 0, top: 0, width: 100, height: 50 });
    const right = makeMockNode('right', { left: 140, top: 0, width: 100, height: 50 });
    const modalBtn = makeMockNode('modal', { left: 50, top: 200, width: 100, height: 50 });
    const root = { querySelectorAll: () => [left, right] };
    const modal = { querySelectorAll: () => [modalBtn] };

    assert.equal(collectFocusableElements(root).length, 2);
    const nearest = findNearestRectInDirection(
      left.getBoundingClientRect(),
      [{ element: right, rect: right.getBoundingClientRect() }],
      'right',
    );
    assert.ok(nearest);
    assert.equal(nearest.element, right);

    const sut = createSpatialDomNavigator({ rootContainer: root });
    sut.focusElement(left);
    const moved = sut.move('right');
    assert.equal(moved, right);
    assert.equal(right.isFocused(), true);
    assert.equal(right.isScrolled(), true);

    sut.setFocusTrap(modal);
    assert.equal(sut.move('right'), modalBtn);
  });
});
