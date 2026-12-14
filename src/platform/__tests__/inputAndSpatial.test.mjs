import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '../../core/eventBus.js';
import { createInputManager, INPUT_ACTIONS } from '../input/index.js';
import {
  collectFocusableElements,
  createSpatialDomNavigator,
  findNearestRectInDirection,
} from '../spatialDomNavigator.js';

describe('createInputManager', () => {
  let eventBus;
  let sut;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createInputManager({
      eventBus,
      deviceContext: { clientClass: 'smart-tv' },
    });
  });

  it('maps TV remote keycodes and respects Backspace inside text inputs', () => {
    const actions = [];
    eventBus.on('input:action', (ev) => actions.push(ev.action));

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
    assert.equal(results[0].action, INPUT_ACTIONS.RIGHT);
  });
});

describe('createSpatialDomNavigator', () => {
  function makeMockNode(id, rect) {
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
