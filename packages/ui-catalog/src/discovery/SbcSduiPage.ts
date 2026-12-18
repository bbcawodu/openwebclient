import {
  resolveSduiSections,
  validateSduiDocument,
  type ExperimentEngine,
  type FeatureFlags,
  type SduiCapabilityContext,
  type SduiPageDocument,
  type SduiResolvedSection,
  type SduiResolveResult,
} from '@openwebclient/core';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import { buildSafeSduiTagAllowlist } from './sduiAllowlist.ts';
import { mountSduiShadowRoot } from './sduiDomMount.ts';

/** Detail payload emitted by `<sbc-sdui-page>` via `sbc-sdui-rendered`. */
export interface SduiPageRenderedDetail {
  readonly layoutId: string;
  readonly etag: string;
  readonly renderedCount: number;
  readonly skippedCount: number;
  readonly fallbackCount: number;
  readonly diagnostics: SduiResolveResult['diagnostics'];
  readonly usedStaticFallback: boolean;
}

const EMPTY_RESULT: SduiResolveResult = Object.freeze({
  layoutId: 'empty',
  etag: '',
  sections: Object.freeze([]),
  diagnostics: Object.freeze([]),
  skippedCount: 0,
  fallbackCount: 0,
});

/**
 * Server-Driven UI page renderer (`<sbc-sdui-page>`) mounting allowlisted `<sbc-*>` sections
 * with capability filtering, kill-switches, bandit variants, forward-compatible fallbacks, and LRUD markers.
 */
export class SbcSduiPage extends BaseElement {
  private _document: unknown = null;
  private _capabilityContext: SduiCapabilityContext | null = null;
  private _killSwitches: Readonly<Record<string, boolean>> | ReadonlySet<string> | null = null;
  private _featureFlags: Pick<FeatureFlags, 'isEnabled'> | null = null;
  private _experimentEngine: Pick<ExperimentEngine, 'assign'> | null = null;
  private _subjectId = 'anonymous';
  private _banditArms: Readonly<Record<string, string>> | null = null;
  private _tagAllowlist: Readonly<Record<string, string>> | null = null;
  private _staticFallback: SduiPageDocument | null = null;
  private _lastResult: SduiResolveResult = EMPTY_RESULT;

  set document(val: unknown) { this._document = val ?? null; this.render(); }
  get document(): unknown { return this._document; }

  set capabilityContext(val: SduiCapabilityContext | null | undefined) { this._capabilityContext = val ?? null; this.render(); }
  get capabilityContext(): SduiCapabilityContext | null { return this._capabilityContext; }

  set killSwitches(val: Readonly<Record<string, boolean>> | ReadonlySet<string> | null | undefined) { this._killSwitches = val ?? null; this.render(); }
  set featureFlags(val: Pick<FeatureFlags, 'isEnabled'> | null | undefined) { this._featureFlags = val ?? null; this.render(); }
  set experimentEngine(val: Pick<ExperimentEngine, 'assign'> | null | undefined) { this._experimentEngine = val ?? null; this.render(); }
  set subjectId(val: string | null | undefined) { this._subjectId = val?.trim() || 'anonymous'; this.render(); }
  set banditArms(val: Readonly<Record<string, string>> | null | undefined) { this._banditArms = val ?? null; this.render(); }
  set tagAllowlist(val: Readonly<Record<string, string>> | null | undefined) { this._tagAllowlist = val ?? null; this.render(); }
  set staticFallback(val: SduiPageDocument | null | undefined) { this._staticFallback = val ?? null; this.render(); }

  getRenderedSections(): readonly SduiResolvedSection[] { return this._lastResult.sections; }
  getLastResult(): SduiResolveResult { return this._lastResult; }

  connectedCallback(): void {
    this.render();
  }

  /** Validates, resolves, and mounts an SDUI document (falling back safely on malformed input). */
  renderDocument(rawDoc: unknown): SduiResolveResult {
    this._document = rawDoc ?? null;
    return this.render();
  }

  render(): SduiResolveResult {
    const root = ensureShadowRoot(this);
    const allowlist = buildSafeSduiTagAllowlist(this._tagAllowlist);
    const { activeDoc, usedStaticFallback } = this.selectValidDocument();

    const result = activeDoc
      ? resolveSduiSections(activeDoc, {
          capabilityContext: this._capabilityContext,
          allowedComponentTypes: allowlist,
          featureFlags: this._featureFlags,
          killSwitches: this._killSwitches,
          experimentEngine: this._experimentEngine,
          subjectId: this._subjectId,
          banditArms: this._banditArms,
        })
      : EMPTY_RESULT;

    this._lastResult = result;
    if (root) mountSduiShadowRoot(this, root, result, allowlist);

    const detail: SduiPageRenderedDetail = {
      layoutId: result.layoutId,
      etag: result.etag,
      renderedCount: result.sections.length,
      skippedCount: result.skippedCount,
      fallbackCount: result.fallbackCount,
      diagnostics: result.diagnostics,
      usedStaticFallback,
    };
    emitComponentEvent(this, 'sbc-sdui-rendered', { ...detail });

    return result;
  }

  private selectValidDocument(): { activeDoc: SduiPageDocument | null; usedStaticFallback: boolean } {
    if (this._document !== null && this._document !== undefined) {
      const checked = validateSduiDocument(this._document);
      if (checked.ok) return { activeDoc: checked.document, usedStaticFallback: false };
    }

    if (this._staticFallback) {
      const checkedFallback = validateSduiDocument(this._staticFallback);
      if (checkedFallback.ok) return { activeDoc: checkedFallback.document, usedStaticFallback: true };
    }

    return { activeDoc: null, usedStaticFallback: false };
  }
}
