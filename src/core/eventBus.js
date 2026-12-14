/**
 * Plain-JS event bus built on standard EventTarget / CustomEvent semantics.
 * Supports namespaced events, once listeners, wildcard subscriptions ('*'),
 * and bounded diagnostic history for DevTools / telemetry inspection.
 */
export function createEventBus({ maxHistory = 100 } = {}) {
  const target = new EventTarget();
  const history = [];

  function record(type, detail) {
    history.push({ type, detail, timestamp: Date.now() });
    if (history.length > maxHistory) {
      history.shift();
    }
  }

  function emit(type, detail = {}) {
    if (!type || typeof type !== 'string') {
      throw new Error('Event type must be a non-empty string.');
    }
    record(type, detail);
    target.dispatchEvent(new CustomEvent(type, { detail }));
    if (type !== '*') {
      target.dispatchEvent(new CustomEvent('*', { detail: { type, detail } }));
    }
    return detail;
  }

  function on(type, handler) {
    const wrapped = (event) => handler(event.detail, event);
    target.addEventListener(type, wrapped);
    return () => target.removeEventListener(type, wrapped);
  }

  function once(type, handler) {
    const unsubscribe = on(type, (detail, event) => {
      unsubscribe();
      handler(detail, event);
    });
    return unsubscribe;
  }

  function getHistory() {
    return history.slice();
  }

  function clearHistory() {
    history.length = 0;
  }

  return Object.freeze({
    emit,
    on,
    once,
    getHistory,
    clearHistory,
  });
}
