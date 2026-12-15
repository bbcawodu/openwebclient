import type {
  EventBus,
  PluginDescriptor,
  PluginRegistry,
  ReactiveStore,
  Unsubscribe,
} from './types.ts';

/** Shared EventBus and reactive store references injected into registered plugins on install. */
export interface CreatePluginRegistryOptions {
  eventBus?: EventBus | null;
  store?: ReactiveStore | null;
}

interface RegisteredPluginEntry {
  readonly name: string;
  readonly install: PluginDescriptor['install'];
  readonly destroy: () => void;
}

/**
 * Self-registering plugin lifecycle registry (RFC-001 §4.4).
 * Core hosts expose `{ register, destroy, destroyAll, list }` so independent
 * domain plugins attach via `{ name, install, destroy }` without tight imports.
 */
export function createPluginRegistry({
  eventBus = null,
  store = null,
}: CreatePluginRegistryOptions = {}): PluginRegistry {
  const plugins = new Map<string, RegisteredPluginEntry>();

  function register(pluginDescriptor: PluginDescriptor): Unsubscribe {
    if (!pluginDescriptor || typeof pluginDescriptor !== 'object') {
      throw new TypeError('pluginRegistry.register: pluginDescriptor must be an object');
    }

    const { name, install, destroy } = pluginDescriptor;
    if (typeof name !== 'string' || !name.trim()) {
      throw new TypeError('pluginRegistry.register: pluginDescriptor must contain a non-empty name');
    }

    if (typeof install !== 'function') {
      throw new TypeError(`pluginRegistry.register: plugin "${name}" must provide an install() function`);
    }
    if (destroy !== undefined && typeof destroy !== 'function') {
      throw new TypeError(`pluginRegistry.register: plugin "${name}" destroy must be a function when provided`);
    }

    if (plugins.has(name)) {
      unregister(name);
    }

    const teardownFromInstall = install({ eventBus, store });
    const normalizedDestroy: () => void =
      typeof destroy === 'function'
        ? destroy
        : typeof teardownFromInstall === 'function'
          ? teardownFromInstall
          : () => {};

    const entry: RegisteredPluginEntry = Object.freeze({
      name,
      install,
      destroy: normalizedDestroy,
    });
    plugins.set(name, entry);

    if (eventBus) {
      eventBus.emit('plugin:registered', { name });
    }

    return () => unregister(name);
  }

  function unregister(name: string): boolean {
    const entry = plugins.get(name);
    if (!entry) return false;

    plugins.delete(name);
    try {
      entry.destroy();
    } catch (error: unknown) {
      console.warn(`pluginRegistry: error destroying plugin "${name}":`, error);
    }

    if (eventBus) {
      eventBus.emit('plugin:destroyed', { name });
    }
    return true;
  }

  function destroyAll(): void {
    for (const name of Array.from(plugins.keys()).reverse()) {
      unregister(name);
    }
  }

  function list(): string[] {
    return Array.from(plugins.keys());
  }

  function has(name: string): boolean {
    return plugins.has(name);
  }

  return Object.freeze({
    register,
    unregister,
    destroy: unregister,
    destroyAll,
    list,
    has,
  });
}
