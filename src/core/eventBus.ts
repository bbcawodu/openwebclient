import type { EventBus, EventBusHandler, EventBusHistoryEntry, Unsubscribe } from './types.ts';

/** Configuration for `createEventBus`, including bounded diagnostic history retention. */
export interface CreateEventBusOptions {
  maxHistory?: number;
}

/**
 * Plain-TS event bus built on standard EventTarget / CustomEvent semantics.
 * Supports namespaced events, once listeners, wildcard subscriptions ('*'),
 * and bounded diagnostic history for DevTools / telemetry inspection.
 */
export function createEventBus({ maxHistory = 100 }: CreateEventBusOptions = {}): EventBus {
  const target = new EventTarget();
  const history: EventBusHistoryEntry[] = [];

  function record(type: string, detail: unknown): void {
    history.push({ type, detail, timestamp: Date.now() });
    if (history.length > maxHistory) {
      history.shift();
    }
  }

  function emit<T = Record<string, unknown>>(type: string, detail: T = {} as T): T {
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

  function on<T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe {
    const wrapped = (event: Event): void => {
      const customEvent = event as CustomEvent<T>;
      handler(customEvent.detail, customEvent);
    };
    target.addEventListener(type, wrapped);
    return () => target.removeEventListener(type, wrapped);
  }

  function once<T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe {
    const unsubscribe = on<T>(type, (detail, event) => {
      unsubscribe();
      handler(detail, event);
    });
    return unsubscribe;
  }

  function getHistory(): EventBusHistoryEntry[] {
    return history.slice();
  }

  function clearHistory(): void {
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
