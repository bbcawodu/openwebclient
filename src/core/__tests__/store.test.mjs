import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '../../../dist-lib/core/eventBus.js';
import {
  createComputed,
  createDefaultClientState,
  createReactiveStore,
  createSignal,
} from '../../../dist-lib/core/store/index.js';

describe('Reactive Store & Signals', () => {
  let eventBus;
  let sut;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createReactiveStore({
      initialState: createDefaultClientState(),
      eventBus,
    });
  });

  it('updates signal and computed subscribers only when values change', () => {
    const count = createSignal(1);
    const doubled = createComputed([count], (v) => v * 2);
    const observed = [];
    doubled.subscribe((val) => observed.push(val));

    count.set(1);
    count.set(4);

    assert.equal(doubled.get(), 8);
    assert.deepEqual(observed, [8]);
    doubled.dispose();
  });

  it('handles session, profile, settings, and playhead reducer transitions', () => {
    sut.dispatch('AUTH/SET_SESSION', {
      status: 'authenticated',
      user: { name: 'Alex' },
      token: 'tok-1',
    });
    sut.dispatch('PROFILE/SELECT', 'prof-kids');
    sut.dispatch('SETTINGS/UPDATE', { appLanguage: 'ar-SA', textDirection: 'rtl' });
    sut.dispatch('PLAYHEAD/UPDATE', {
      itemId: 'ep-1',
      positionSec: 42,
      durationSec: 120,
      state: 'playing',
    });

    const state = sut.getState();
    assert.equal(state.session.authenticated, true);
    assert.equal(state.profiles.activeProfileId, 'prof-kids');
    assert.equal(state.settings.textDirection, 'rtl');
    assert.equal(state.playhead.positionSec, 42);
  });

  it('records and clears watch history and manages notifications', () => {
    sut.dispatch('HISTORY/RECORD', { id: 'm1', title: 'Movie 1' });
    assert.equal(sut.getState().watchHistory.length, 1);

    sut.dispatch('HISTORY/CLEAR');
    assert.equal(sut.getState().watchHistory.length, 0);

    sut.dispatch('NOTIFICATION/PUSH', { id: 'n1', message: 'Saved' });
    assert.equal(sut.getState().notifications.length, 1);

    sut.dispatch('NOTIFICATION/DISMISS', 'n1');
    assert.equal(sut.getState().notifications.length, 0);
  });

  it('notifies store.select subscribers only when selected slice changes', () => {
    const emitted = [];
    eventBus.on('store:STATE/PATCH', (ev) => emitted.push(ev.action.type));

    const observed = [];
    const unsub = sut.select(
      (s) => s.watchlist.length,
      (len) => observed.push(len),
    );

    sut.dispatch('SETTINGS/UPDATE', { closedCaptions: true });
    sut.dispatch('STATE/PATCH', { watchlist: [{ id: 'x' }] });
    unsub();

    assert.deepEqual(observed, [0, 1]);
    assert.deepEqual(emitted, ['STATE/PATCH']);
  });
});
