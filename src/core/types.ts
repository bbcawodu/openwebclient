export type Unsubscribe = () => void;

export interface EventBusHistoryEntry {
  type: string;
  detail: unknown;
  timestamp: number;
}

export type EventBusHandler<T = unknown> = (detail: T, event: CustomEvent<T>) => void;

export interface EventBus {
  emit<T = Record<string, unknown>>(type: string, detail?: T): T;
  on<T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe;
  once<T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe;
  getHistory(): EventBusHistoryEntry[];
  clearHistory(): void;
}

export type SignalListener<T> = (next: T, prev: T | undefined) => void;

export interface Signal<T> {
  get(): T;
  set(nextValue: T | ((prev: T) => T)): T;
  subscribe(listener: SignalListener<T>, options?: { immediate?: boolean }): Unsubscribe;
}

export interface ComputedSignal<T> {
  get(): T;
  subscribe(listener: SignalListener<T>, options?: { immediate?: boolean }): Unsubscribe;
  dispose(): void;
}

export interface StoreAction<TPayload = unknown> {
  type: string;
  payload?: TPayload;
}

export type StoreReducer<TState extends Record<string, unknown> = Record<string, unknown>> = (
  prev: TState,
  payload: unknown,
  action?: StoreAction,
) => TState;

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

export interface PluginInstallContext {
  eventBus: EventBus | null;
  store: ReactiveStore | null;
}

export interface PluginDescriptor {
  name: string;
  install(context?: PluginInstallContext): Unsubscribe | void;
  destroy?(): void;
}

export interface PluginRegistry {
  register(pluginDescriptor: PluginDescriptor): Unsubscribe;
  unregister(name: string): boolean;
  destroy(name: string): boolean;
  destroyAll(): void;
  list(): string[];
  has(name: string): boolean;
}

export interface RouteDefinition {
  path: string;
  view?: string;
  title?: string;
  requiresAuth?: boolean;
  [key: string]: unknown;
}

export interface RouteState {
  path: string;
  params: Record<string, string>;
  query: Record<string, string>;
  matched: RouteDefinition | null;
  href?: string;
}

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

export interface FeatureFlags {
  isEnabled(flagName: string, fallback?: boolean): boolean;
  getValue<T = unknown>(flagName: string, fallback?: T): T | unknown;
  setOverride(flagName: string, value: unknown): void;
  getAll(): Record<string, unknown>;
}

export interface TelemetryEnvelope {
  readonly eventName: string;
  readonly timestamp: number;
  readonly sessionId: string;
  readonly targetId: string;
  readonly clientClass: string;
  readonly context: Readonly<Record<string, unknown>>;
  readonly properties: Readonly<Record<string, unknown>>;
}

export interface TelemetryPipeline {
  readonly sessionId: string;
  track(eventName: string, properties?: Record<string, unknown>): TelemetryEnvelope;
  setContext(patch?: Record<string, unknown>): Record<string, unknown>;
  getContext(): Record<string, unknown>;
  getEvents(): TelemetryEnvelope[];
  flush(): TelemetryEnvelope[];
  clear(): void;
}

export interface AccessibilityAnnouncer {
  announce(message: string, options?: { politeness?: 'polite' | 'assertive' }): void;
}
