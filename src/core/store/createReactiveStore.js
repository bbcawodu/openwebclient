import { BUILT_IN_REDUCERS, createDefaultClientState } from './defaultState.js';
import { createSignal } from './signals.js';

export function createReactiveStore({
  initialState = createDefaultClientState(),
  reducers = {},
  eventBus = null,
} = {}) {
  const stateSignal = createSignal(structuredClone(initialState));

  function getState() {
    return stateSignal.get();
  }

  function dispatch(actionOrType, payload) {
    const action =
      typeof actionOrType === 'string'
        ? { type: actionOrType, payload }
        : actionOrType;

    if (!action || typeof action.type !== 'string') {
      throw new Error('Action must include a string "type".');
    }

    const prevState = stateSignal.get();
    const reducer = reducers[action.type] ?? BUILT_IN_REDUCERS[action.type];
    const nextState =
      typeof reducer === 'function'
        ? reducer(prevState, action.payload, action)
        : prevState;

    stateSignal.set(nextState);
    if (eventBus) {
      eventBus.emit(`store:${action.type}`, { action, state: nextState });
    }
    return nextState;
  }

  function select(selectorFn, listener, { immediate = true } = {}) {
    let lastSelected = selectorFn(stateSignal.get());
    if (immediate) listener(lastSelected, undefined);
    return stateSignal.subscribe((next) => {
      const selected = selectorFn(next);
      if (!Object.is(selected, lastSelected)) {
        const prev = lastSelected;
        lastSelected = selected;
        listener(selected, prev);
      }
    });
  }

  return Object.freeze({
    getState,
    dispatch,
    select,
    subscribe: stateSignal.subscribe,
  });
}
