export function createFeatureFlags({
  defaults = {},
  platformOverrides = {},
  runtimeOverrides = {},
  eventBus = null,
} = {}) {
  const flags = { ...defaults, ...platformOverrides, ...runtimeOverrides };

  function isEnabled(flagName, fallback = false) {
    if (Object.prototype.hasOwnProperty.call(flags, flagName)) {
      return Boolean(flags[flagName]);
    }
    return fallback;
  }

  function getValue(flagName, fallback = undefined) {
    return Object.prototype.hasOwnProperty.call(flags, flagName) ? flags[flagName] : fallback;
  }

  function setOverride(flagName, value) {
    flags[flagName] = value;
    if (eventBus) {
      eventBus.emit('flags:updated', { flagName, value, all: { ...flags } });
    }
  }

  function getAll() {
    return { ...flags };
  }

  return Object.freeze({ isEnabled, getValue, setOverride, getAll });
}
