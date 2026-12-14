/**
 * Self-registering plugin lifecycle registry (RFC-001 §4.4).
 * Core hosts expose `{ register, destroy, destroyAll, list }` so independent
 * domain plugins attach via `{ name, install, destroy }` without tight imports.
 */
export function createPluginRegistry({ eventBus = null, store = null } = {}) {
  const plugins = new Map();

  function register(pluginDescriptor) {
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
    const normalizedDestroy =
      typeof destroy === 'function'
        ? destroy
        : typeof teardownFromInstall === 'function'
          ? teardownFromInstall
          : () => {};

    const entry = Object.freeze({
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

  function unregister(name) {
    const entry = plugins.get(name);
    if (!entry) return false;
    plugins.delete(name);
    try {
      entry.destroy();
    } catch (error) {
      console.warn(`pluginRegistry: error destroying plugin "${name}":`, error);
    }
    if (eventBus) {
      eventBus.emit('plugin:destroyed', { name });
    }
    return true;
  }

  function destroyAll() {
    for (const name of Array.from(plugins.keys()).reverse()) {
      unregister(name);
    }
  }

  function list() {
    return Array.from(plugins.keys());
  }

  function has(name) {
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
