import { sanitizeSduiProps } from './validateSduiDocument.ts';
import type {
  SduiCapabilityContext,
  SduiDiagnosticReason,
  SduiPageDocument,
  SduiResolutionDiagnostic,
  SduiResolvedSection,
  SduiResolveOptions,
  SduiResolveResult,
  SduiSectionNode,
  SduiVisibilityRule,
} from './types.ts';

function isVisible(rules: SduiVisibilityRule | undefined, ctx: SduiCapabilityContext | null | undefined): boolean {
  if (!rules) return true;

  if (rules.disableOnLowMemory && Boolean(ctx?.lowMemoryMode ?? ctx?.videoCapabilityProfile?.lowMemoryMode)) return false;
  if (rules.clientClasses?.length && (!ctx?.clientClass || !rules.clientClasses.includes(ctx.clientClass))) return false;
  if (rules.excludeClientClasses?.length && ctx?.clientClass && rules.excludeClientClasses.includes(ctx.clientClass)) return false;

  const caps = ctx?.capabilities;
  return !rules.requiredCapabilities?.length || rules.requiredCapabilities.every((c) =>
    Array.isArray(caps) ? caps.includes(c) : Boolean(caps && (caps as Readonly<Record<string, boolean>>)[c] === true),
  );
}

function isKilled(key: string | undefined, opts: SduiResolveOptions): boolean {
  if (!key) return false;
  if (opts.featureFlags && !opts.featureFlags.isEnabled(key, true)) return true;

  const sw = opts.killSwitches;
  return Boolean(sw && (sw instanceof Set ? sw.has(key) : (sw as Readonly<Record<string, boolean>>)[key] === true));
}

function isAllowed(type: string, allowed: SduiResolveOptions['allowedComponentTypes']): boolean {
  if (!allowed) return true;
  if (allowed instanceof Set) return allowed.has(type);
  return Array.isArray(allowed) ? allowed.includes(type) : Object.prototype.hasOwnProperty.call(allowed, type);
}

/**
 * Filters, evaluates kill-switches/bandits, sanitizes props, and applies forward-compatible
 * fallback resolution across all sections in an `SduiPageDocument`.
 */
export function resolveSduiSections(doc: SduiPageDocument, options: SduiResolveOptions = {}): SduiResolveResult {
  const maxDepth = Math.max(0, Math.min(3, options.maxFallbackDepth ?? 3));
  const sections: SduiResolvedSection[] = [];
  const diagnostics: SduiResolutionDiagnostic[] = [];
  let skippedCount = 0;
  let fallbackCount = 0;

  const note = (
    sectionId: string,
    componentType: string,
    reason: SduiDiagnosticReason,
    resolvedComponentType?: string,
    armId?: string,
  ): void => {
    diagnostics.push({
      sectionId,
      componentType,
      reason,
      ...(resolvedComponentType ? { resolvedComponentType } : {}),
      ...(armId ? { armId } : {}),
    });
  };

  function tryFallback(
    node: SduiSectionNode,
    componentType: string,
    depth: number,
    fbReason: SduiDiagnosticReason,
    skipReason: SduiDiagnosticReason,
  ): SduiResolvedSection | null {
    if (!node.fallbackSection || depth >= maxDepth) {
      note(node.id, componentType, node.fallbackSection && skipReason === 'unknown-component-skipped' ? 'fallback-depth-exceeded' : skipReason);
      skippedCount += 1;
      return null;
    }

    note(node.id, componentType, fbReason, node.fallbackSection.componentType);
    fallbackCount += 1;
    return resolveNode(node.fallbackSection, depth + 1, true);
  }

  function resolveNode(node: SduiSectionNode, depth: number, usedFallback: boolean): SduiResolvedSection | null {
    if (!isVisible(node.visibilityRules, options.capabilityContext)) {
      note(node.id, node.componentType, 'visibility-filtered');
      skippedCount += 1;
      return null;
    }

    if (isKilled(node.killSwitchKey, options)) {
      return tryFallback(node, node.componentType, depth, 'kill-switch-fallback', 'kill-switched');
    }

    const armId =
      node.experimentKey && node.variants
        ? (options.banditArms?.[node.experimentKey] ??
          options.experimentEngine?.assign(node.experimentKey, options.subjectId ?? 'anonymous')?.armId)
        : undefined;
    const variant = armId ? node.variants?.[armId] : undefined;

    const componentType = variant?.componentType || node.componentType;
    if (armId && variant) note(node.id, node.componentType, 'bandit-variant-applied', componentType, armId);

    if (!isAllowed(componentType, options.allowedComponentTypes)) {
      return tryFallback(node, componentType, depth, 'unknown-component-fallback', 'unknown-component-skipped');
    }

    return Object.freeze({
      id: node.id,
      componentType,
      props: Object.freeze(sanitizeSduiProps({ ...(node.props ?? {}), ...(variant?.props ?? {}) })),
      actions: Object.freeze({ ...(node.actions ?? {}), ...(variant?.actions ?? {}) }),
      usedFallback,
      ...(armId && variant ? { appliedVariantArm: armId } : {}),
    });
  }

  for (const s of doc.sections) {
    const out = resolveNode(s, 0, false);
    if (out) sections.push(out);
  }

  return Object.freeze({
    layoutId: doc.layoutId,
    etag: doc.etag,
    sections: Object.freeze(sections),
    diagnostics: Object.freeze(diagnostics),
    skippedCount,
    fallbackCount,
  });
}
