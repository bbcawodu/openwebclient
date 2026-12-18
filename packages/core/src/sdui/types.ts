import type { ExperimentEngine } from '../experiments/types.ts';
import type { FeatureFlags } from '../types.ts';
import type { PersistedStorage } from '../web/persistedStorage.ts';

/** Capability and device-class visibility constraints for an SDUI section. */
export interface SduiVisibilityRule {
  readonly clientClasses?: readonly string[];
  readonly excludeClientClasses?: readonly string[];
  readonly requiredCapabilities?: readonly string[];
  readonly disableOnLowMemory?: boolean;
}

/** Declarative user action attached to an SDUI section. */
export interface SduiAction {
  readonly type: string;
  readonly target?: string;
  readonly payload?: Readonly<Record<string, unknown>>;
}

/** Experiment or bandit variant override applied to an SDUI section slot. */
export interface SduiSectionVariant {
  readonly componentType?: string;
  readonly props?: Readonly<Record<string, unknown>>;
  readonly actions?: Readonly<Record<string, SduiAction>>;
}

/** Single server-driven UI section node with optional rules, kill-switch, bandit variants, and fallback. */
export interface SduiSectionNode {
  readonly id: string;
  readonly componentType: string;
  readonly props?: Readonly<Record<string, unknown>>;
  readonly actions?: Readonly<Record<string, SduiAction>>;
  readonly visibilityRules?: SduiVisibilityRule;
  readonly killSwitchKey?: string;
  readonly experimentKey?: string;
  readonly variants?: Readonly<Record<string, SduiSectionVariant>>;
  readonly fallbackSection?: SduiSectionNode;
}

/** Versioned Server-Driven UI page layout document delivered over JSON. */
export interface SduiPageDocument {
  readonly schemaVersion: number;
  readonly layoutId: string;
  readonly etag: string;
  readonly ttlSeconds?: number;
  readonly sections: readonly SduiSectionNode[];
}

/** Structural device capability subset compatible with `@openwebclient/platform` `DeviceContext`. */
export interface SduiCapabilityContext {
  readonly clientClass?: string;
  readonly capabilities?: readonly string[] | Readonly<Record<string, boolean>>;
  readonly lowMemoryMode?: boolean;
  readonly videoCapabilityProfile?: { readonly lowMemoryMode?: boolean };
}

/** Machine-readable diagnostic reason emitted while filtering or falling back SDUI sections. */
export type SduiDiagnosticReason =
  | 'visibility-filtered' | 'kill-switched' | 'kill-switch-fallback' | 'unknown-component-fallback'
  | 'unknown-component-skipped' | 'fallback-depth-exceeded' | 'bandit-variant-applied';

/** Structured resolution diagnostic entry for observability and DevTools inspection. */
export interface SduiResolutionDiagnostic {
  readonly sectionId: string;
  readonly componentType: string;
  readonly reason: SduiDiagnosticReason;
  readonly resolvedComponentType?: string;
  readonly armId?: string;
}

/** Validated, sanitized, capability-filtered SDUI section ready to mount. */
export interface SduiResolvedSection {
  readonly id: string;
  readonly componentType: string;
  readonly props: Readonly<Record<string, unknown>>;
  readonly actions: Readonly<Record<string, SduiAction>>;
  readonly usedFallback: boolean;
  readonly appliedVariantArm?: string;
}

/** Discriminated validation outcome returned by `validateSduiDocument`. */
export type SduiValidationResult =
  | { readonly ok: true; readonly document: SduiPageDocument }
  | { readonly ok: false; readonly errors: readonly string[] };

/** Options controlling SDUI section filtering, kill-switches, bandit variants, and allowlist fallback. */
export interface SduiResolveOptions {
  readonly capabilityContext?: SduiCapabilityContext | null;
  readonly allowedComponentTypes?: readonly string[] | ReadonlySet<string> | Readonly<Record<string, string>> | null;
  readonly featureFlags?: Pick<FeatureFlags, 'isEnabled'> | null;
  readonly killSwitches?: Readonly<Record<string, boolean>> | ReadonlySet<string> | null;
  readonly experimentEngine?: Pick<ExperimentEngine, 'assign'> | null;
  readonly subjectId?: string;
  readonly banditArms?: Readonly<Record<string, string>> | null;
  readonly maxFallbackDepth?: number;
}

/** Resolved SDUI layout sections plus structured fallback and skip diagnostics. */
export interface SduiResolveResult {
  readonly layoutId: string;
  readonly etag: string;
  readonly sections: readonly SduiResolvedSection[];
  readonly diagnostics: readonly SduiResolutionDiagnostic[];
  readonly skippedCount: number;
  readonly fallbackCount: number;
}

/** Minimal HTTP response contract injected into `createSduiLayoutClient`. */
export interface SduiFetchResponseLike {
  readonly status: number;
  readonly ok?: boolean;
  readonly headers?: { get(name: string): string | null } | Readonly<Record<string, string>>;
  json(): Promise<unknown>;
}

/** Injectable fetch function signature for `createSduiLayoutClient`. */
export type SduiFetchImpl = (url: string, init?: { readonly headers?: Readonly<Record<string, string>>; readonly signal?: AbortSignal }) => Promise<SduiFetchResponseLike>;

/** Configuration options for `createSduiLayoutClient`. */
export interface SduiClientOptions {
  readonly endpointUrl: string;
  readonly fetchImpl?: SduiFetchImpl;
  readonly storage?: PersistedStorage | null;
  readonly cacheKey?: string;
  readonly defaultTtlMs?: number;
  readonly staticFallbackDocument?: SduiPageDocument | null;
  readonly now?: () => number;
}

/** Origin of a layout returned by `SduiLayoutClient.fetchLayout`. */
export type SduiFetchSource = 'network' | 'not-modified' | 'cache-swr' | 'cache-fallback' | 'static-fallback';

/** Outcome of `SduiLayoutClient.fetchLayout`, including optional background SWR promise. */
export interface SduiFetchResult {
  readonly ok: boolean;
  readonly source: SduiFetchSource;
  readonly document: SduiPageDocument | null;
  readonly etag: string | null;
  readonly stale: boolean;
  readonly errors: readonly string[];
  readonly revalidationPromise?: Promise<SduiFetchResult>;
}

/** ETag + Stale-While-Revalidate SDUI layout client backed by quota-safe persistence. */
export interface SduiLayoutClient {
  getCached(): SduiPageDocument | null;
  fetchLayout(options?: { readonly forceNetwork?: boolean; readonly signal?: AbortSignal }): Promise<SduiFetchResult>;
  clearCache(): void;
}
