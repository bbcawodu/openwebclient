/** Structural feature-flag subset used by `BaseElement` real-time kill-switches. */
export interface ComponentFeatureFlagsLike {
  isEnabled(flagName: string, fallback?: boolean): boolean;
}

/** Structural EventBus subset for subscribing to live `flags:updated` kill-switch transitions. */
export interface ComponentFlagBusLike {
  on(eventName: string, listener: (payload: unknown) => void): () => void;
}

let activeComponentFlags: ComponentFeatureFlagsLike | null = null;
let activeComponentFlagBus: ComponentFlagBusLike | null = null;

/** Registers global DI feature flags and optional EventBus for live `<sbc-*>` kill-switches. */
export function setComponentFeatureFlags(
  flags: ComponentFeatureFlagsLike | null,
  eventBus: ComponentFlagBusLike | null = null,
): void {
  activeComponentFlags = flags;
  activeComponentFlagBus = eventBus;
}

/** Returns true when `killSwitchKey` is explicitly disabled in the registered `FeatureFlags` store. */
export function isComponentKilled(killSwitchKey: string | null | undefined): boolean {
  if (!killSwitchKey || !activeComponentFlags) return false;
  return !activeComponentFlags.isEnabled(killSwitchKey, true);
}

/**
 * Evaluates `killSwitchKey` immediately and subscribes to live `flags:updated` transitions
 * so mounted Web Components hide/teardown in `< 50ms` with zero page reload.
 */
export function bindComponentKillSwitch(
  killSwitchKey: string | null | undefined,
  onChange: (killed: boolean) => void,
): () => void {
  if (!killSwitchKey) return () => {};

  let lastKilled = isComponentKilled(killSwitchKey);
  onChange(lastKilled);

  if (!activeComponentFlagBus) return () => {};

  return activeComponentFlagBus.on('flags:updated', (payload) => {
    const ev = payload as { flagName?: string } | null | undefined;
    if (ev?.flagName && ev.flagName !== killSwitchKey) return;

    const nextKilled = isComponentKilled(killSwitchKey);
    if (nextKilled === lastKilled) return;
    lastKilled = nextKilled;
    onChange(nextKilled);
  });
}
