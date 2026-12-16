/** Single WCAG 2.1 accessibility audit finding scoped to a DOM or Shadow-DOM selector. */
export interface A11yViolation {
  readonly rule: string;
  readonly severity: 'error' | 'warning';
  readonly message: string;
  readonly selector: string;
}

/** Summary report returned by `runA11yAudit` with pass verdict, violations, and traversal counts. */
export interface A11yAuditReport {
  readonly passed: boolean;
  readonly violations: ReadonlyArray<A11yViolation>;
  readonly checkedNodes: number;
  readonly shadowRootsVisited: number;
}

/** Minimal DOM/Shadow-DOM element surface traversed by `runA11yAudit` in browser or Node tests. */
export interface A11yNodeLike {
  readonly tagName?: string;
  readonly id?: string;
  readonly textContent?: string | null;
  readonly shadowRoot?: A11yNodeLike | null;
  getAttribute?(name: string): string | null;
  querySelectorAll?(selector: string): Iterable<A11yNodeLike>;
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;

  const r = Number.parseInt(full.slice(0, 2), 16) / 255;
  const g = Number.parseInt(full.slice(2, 4), 16) / 255;
  const b = Number.parseInt(full.slice(4, 6), 16) / 255;

  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Computes WCAG 2.1 contrast ratio between two `#RGB`/`#RRGGBB` hex colors. */
export function computeContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/**
 * Clean-room WCAG 2.1 AA accessibility DOM + Shadow DOM auditor checking image `alt` text,
 * button/input accessible names, per-scope duplicate IDs, and `<main>` landmark presence.
 */
export function runA11yAudit(
  root: A11yNodeLike,
  options: { requireMainLandmark?: boolean; includeShadowDom?: boolean } = {},
): A11yAuditReport {
  const { requireMainLandmark = false, includeShadowDom = true } = options;
  const violations: A11yViolation[] = [];
  let checkedNodes = 0;
  let shadowRootsVisited = 0;
  let hasMain = false;

  function auditScope(scopeRoot: A11yNodeLike, prefix: string): void {
    const nodes = scopeRoot.querySelectorAll ? [...scopeRoot.querySelectorAll('*')] : [];
    const seenIds = new Set<string>();

    for (const node of nodes) {
      checkedNodes += 1;
      const tag = String(node.tagName || '').toLowerCase();
      const id = node.id || node.getAttribute?.('id') || '';
      const selector = `${prefix}${id ? `${tag}#${id}` : tag}`;

      if (id) {
        if (seenIds.has(id)) {
          violations.push({ rule: 'duplicate-id', severity: 'error', message: `Duplicate id="${id}"`, selector });
        }
        seenIds.add(id);
      }

      if (tag === 'main' || node.getAttribute?.('role') === 'main') hasMain = true;

      if (tag === 'img' && node.getAttribute?.('alt') === null) {
        violations.push({ rule: 'img-alt', severity: 'error', message: 'Image element missing alt attribute', selector });
      }

      if (tag === 'button') {
        const text = String(node.textContent || '').trim();
        const label = node.getAttribute?.('aria-label') || node.getAttribute?.('title') || '';
        if (!text && !label) {
          violations.push({ rule: 'button-name', severity: 'error', message: 'Button has no accessible name', selector });
        }
      }

      if (tag === 'input') {
        const type = (node.getAttribute?.('type') || 'text').toLowerCase();
        if (type !== 'hidden') {
          const accessible = node.getAttribute?.('aria-label') || node.getAttribute?.('placeholder') || node.getAttribute?.('id');
          if (!accessible) {
            violations.push({ rule: 'input-label', severity: 'warning', message: 'Input lacks aria-label/id/placeholder', selector });
          }
        }
      }

      if (includeShadowDom && node.shadowRoot) {
        shadowRootsVisited += 1;
        auditScope(node.shadowRoot, `${selector}::shadow/`);
      }
    }
  }

  auditScope(root, '');

  if (requireMainLandmark && !hasMain) {
    violations.push({ rule: 'landmark-main', severity: 'error', message: 'Document missing <main> landmark', selector: 'document' });
  }

  return Object.freeze({
    passed: !violations.some((v) => v.severity === 'error'),
    violations: Object.freeze(violations),
    checkedNodes,
    shadowRootsVisited,
  });
}
