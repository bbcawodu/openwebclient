import type {
  EventBus,
  ReactiveStore,
  SignalListener,
  StoreAction,
  StoreReducer,
  Unsubscribe,
} from '../types.ts';
import { BUILT_IN_REDUCERS, createDefaultClientState, type ClientState } from './defaultState.ts';
import { createSignal } from './signals.ts';

/** Initial state, custom action reducers, and EventBus options for `createReactiveStore`. */
export interface CreateReactiveStoreOptions<
  TState extends Record<string, unknown> = ClientState,
> {
  initialState?: TState;
  reducers?: Record<string, StoreReducer<TState>>;
  eventBus?: EventBus | null;
}

export function createReactiveStore<
  TState extends Record<string, unknown> = ClientState,
>({
  initialState = createDefaultClientState() as unknown as TState,
  reducers = {},
  eventBus = null,
}: CreateReactiveStoreOptions<TState> = {}): ReactiveStore<TState> {
  const stateSignal = createSignal<TState>(structuredClone(initialState));

  function getState(): TState {
    return stateSignal.get();
  }

  function dispatch(actionOrType: string | StoreAction, payload?: unknown): TState {
    const action: StoreAction =
      typeof actionOrType === 'string'
        ? { type: actionOrType, payload }
        : actionOrType;

    if (!action || typeof action.type !== 'string') {
      throw new Error('Action must include a string "type".');
    }

    const prevState = stateSignal.get();
    const customReducer = reducers[action.type];
    const builtInReducer = BUILT_IN_REDUCERS[action.type] as StoreReducer<TState> | undefined;
    const reducer = customReducer ?? builtInReducer;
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

  function select<TSelected>(
    selectorFn: (state: TState) => TSelected,
    listener: SignalListener<TSelected>,
    { immediate = true }: { immediate?: boolean } = {},
  ): Unsubscribe {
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
