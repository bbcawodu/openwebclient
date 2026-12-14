export function createSignal(initialValue) {
  let value = initialValue;
  const listeners = new Set();

  function get() {
    return value;
  }

  function set(nextValue) {
    const resolved =
      typeof nextValue === 'function' ? nextValue(value) : nextValue;
    if (Object.is(resolved, value)) return value;
    const prev = value;
    value = resolved;
    for (const listener of listeners) {
      listener(value, prev);
    }
    return value;
  }

  function subscribe(listener, { immediate = false } = {}) {
    listeners.add(listener);
    if (immediate) listener(value, undefined);
    return () => listeners.delete(listener);
  }

  return Object.freeze({ get, set, subscribe });
}

export function createComputed(sources, computeFn) {
  const output = createSignal(computeFn(...sources.map((s) => s.get())));
  const unsubs = sources.map((source) =>
    source.subscribe(() => {
      output.set(computeFn(...sources.map((s) => s.get())));
    }),
  );

  return Object.freeze({
    get: output.get,
    subscribe: output.subscribe,
    dispose() {
      for (const unsub of unsubs) unsub();
    },
  });
}
