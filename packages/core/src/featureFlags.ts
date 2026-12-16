import type { EventBus, FeatureFlags } from './types.ts';

/** Layered default, platform, and runtime feature-flag overrides plus optional EventBus. */
export interface CreateFeatureFlagsOptions {
  defaults?: Record<string, unknown>;
  platformOverrides?: Record<string, unknown>;
  runtimeOverrides?: Record<string, unknown>;
  eventBus?: EventBus | null;
}

export function createFeatureFlags({
  defaults = {},
  platformOverrides = {},
  runtimeOverrides = {},
  eventBus = null,
}: CreateFeatureFlagsOptions = {}): FeatureFlags {
  const flags: Record<string, unknown> = {
    ...defaults,
    ...platformOverrides,
    ...runtimeOverrides,
  };

  function isEnabled(flagName: string, fallback = false): boolean {
    if (Object.prototype.hasOwnProperty.call(flags, flagName)) {
      return Boolean(flags[flagName]);
    }
    return fallback;
  }

  function getValue<T = unknown>(flagName: string, fallback?: T): T | unknown {
    return Object.prototype.hasOwnProperty.call(flags, flagName) ? flags[flagName] : fallback;
  }

  function setOverride(flagName: string, value: unknown): void {
    flags[flagName] = value;
    if (eventBus) {
      eventBus.emit('flags:updated', { flagName, value, all: { ...flags } });
    }
  }

  function getAll(): Record<string, unknown> {
    return { ...flags };
  }

  return Object.freeze({ isEnabled, getValue, setOverride, getAll });
}
