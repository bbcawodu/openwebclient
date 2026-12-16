export type Unsubscribe = () => void;

/** Bounded diagnostic entry recorded whenever an event is emitted on `EventBus`. */
export interface EventBusHistoryEntry {
  type: string;
  detail: unknown;
  timestamp: number;
}

export type EventBusHandler<T = unknown> = (detail: T, event: CustomEvent<T>) => void;

/** Namespaced pub/sub event bus supporting wildcard listeners and bounded history. */
export interface EventBus {
  emit<T = Record<string, unknown>>(type: string, detail?: T): T;
  on<T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe;
  once<T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe;
  getHistory(): EventBusHistoryEntry[];
  clearHistory(): void;
}

export type SignalListener<T> = (next: T, prev: T | undefined) => void;

/** Writable reactive primitive notifying subscribers on value transitions. */
export interface Signal<T> {
  get(): T;
  set(nextValue: T | ((prev: T) => T)): T;
  subscribe(listener: SignalListener<T>, options?: { immediate?: boolean }): Unsubscribe;
}

/** Read-only derived signal recomputed lazily from upstream reactive sources. */
export interface ComputedSignal<T> {
  get(): T;
  subscribe(listener: SignalListener<T>, options?: { immediate?: boolean }): Unsubscribe;
  dispose(): void;
}

/** Structured action object dispatched to `ReactiveStore` reducers. */
export interface StoreAction<TPayload = unknown> {
  type: string;
  payload?: TPayload;
}

export type StoreReducer<TState extends Record<string, unknown> = Record<string, unknown>> = (
  prev: TState,
  payload: unknown,
  action?: StoreAction,
) => TState;

/** Signal-backed application state container with selector subscriptions and action dispatch. */
export interface ReactiveStore<TState extends Record<string, unknown> = Record<string, unknown>> {
  getState(): TState;
  dispatch(actionOrType: string | StoreAction, payload?: unknown): TState;
  select<TSelected>(
    selectorFn: (state: TState) => TSelected,
    listener: SignalListener<TSelected>,
    options?: { immediate?: boolean },
  ): Unsubscribe;
  subscribe: Signal<TState>['subscribe'];
}

/** Core host dependencies supplied to a plugin's `install` lifecycle hook. */
export interface PluginInstallContext {
  eventBus: EventBus | null;
  store: ReactiveStore | null;
}

/** Self-registering plugin contract defining unique name, `install`, and optional `destroy`. */
export interface PluginDescriptor {
  name: string;
  install(context?: PluginInstallContext): Unsubscribe | void;
  destroy?(): void;
}

/** Registry managing plugin installation, replacement, and reverse-order teardown. */
export interface PluginRegistry {
  register(pluginDescriptor: PluginDescriptor): Unsubscribe;
  unregister(name: string): boolean;
  destroy(name: string): boolean;
  destroyAll(): void;
  list(): string[];
  has(name: string): boolean;
}

/** Declarative route entry pairing a URL pattern with view metadata and auth requirements. */
export interface RouteDefinition {
  path: string;
  view?: string;
  title?: string;
  requiresAuth?: boolean;
  [key: string]: unknown;
}

/** Active navigation snapshot with normalized path, decoded `:params`, query map, and matched route. */
export interface RouteState {
  path: string;
  params: Record<string, string>;
  query: Record<string, string>;
  matched: RouteDefinition | null;
  href?: string;
}

/** Base-path- and packaged-runtime-aware SPA router managing history and route subscriptions. */
export interface ClientRouter {
  readonly basePath: string;
  readonly publicPath: string;
  readonly packaged: boolean;
  getCurrent(): RouteState;
  navigate(targetAppPath: string, options?: { replace?: boolean }): RouteState;
  resolveCurrent(): RouteState;
  start(): Unsubscribe;
  resolveAsset(assetPath: string): string;
  resolveHref(appPath: string): string;
  subscribe(listener: (state: RouteState) => void): Unsubscribe;
}

/** Layered runtime feature-flag reader and override store. */
export interface FeatureFlags {
  isEnabled(flagName: string, fallback?: boolean): boolean;
  getValue<T = unknown>(flagName: string, fallback?: T): T | unknown;
  setOverride(flagName: string, value: unknown): void;
  getAll(): Record<string, unknown>;
}

/** Immutable analytics payload enriched with session, device target, and merged context. */
export interface TelemetryEnvelope {
  readonly eventName: string;
  readonly timestamp: number;
  readonly sessionId: string;
  readonly targetId: string;
  readonly clientClass: string;
  readonly context: Readonly<Record<string, unknown>>;
  readonly properties: Readonly<Record<string, unknown>>;
}

/** Buffered client telemetry dispatcher forwarding envelopes to injected sinks and EventBus. */
export interface TelemetryPipeline {
  readonly sessionId: string;
  track(eventName: string, properties?: Record<string, unknown>): TelemetryEnvelope;
  setContext(patch?: Record<string, unknown>): Record<string, unknown>;
  getContext(): Record<string, unknown>;
  getEvents(): TelemetryEnvelope[];
  getDroppedCount?(): number;
  flush(): TelemetryEnvelope[];
  clear(): void;
}

/** Screen-reader and TTS live-region announcement dispatcher. */
export interface AccessibilityAnnouncer {
  announce(message: string, options?: { politeness?: 'polite' | 'assertive' }): void;
}
