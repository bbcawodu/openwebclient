import { sleep, type CdpClient } from './cdpClient.ts';

/** Single element-level containment or opacity violation captured in headless Chromium. */
export interface BoxContainmentViolation {
  readonly kind: 'html-overflow' | 'svg-text-overflow' | 'invisible-card' | 'page-overflow';
  readonly selector: string;
  readonly detail: string;
}

/** Per-viewport Display Matrix and element-level HTML/SVG box-containment audit report. */
export interface ViewportContainmentReport {
  readonly viewport: string;
  readonly width: number;
  readonly height: number;
  readonly layoutMode: string;
  readonly navChrome: string;
  readonly sideNavLayout: string;
  readonly pageOverflowPx: number;
  readonly violations: ReadonlyArray<BoxContainmentViolation>;
}

/** Canonical viewports audited in sequence (including bidirectional `1280 -> 390 -> 1280` return). */
export const AUDIT_VIEWPORTS: ReadonlyArray<{ readonly name: string; readonly width: number; readonly height: number }> =
  Object.freeze([
    { name: 'desktop-1280', width: 1280, height: 800 },
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'desktop-1440', width: 1440, height: 900 },
    { name: 'desktop-1280-return', width: 1280, height: 800 },
  ]);

const CONTAINMENT_EVAL_EXPR = `(() => {
  const vw = window.innerWidth;
  const pageOverflowPx = Math.max(0, Math.round(document.documentElement.scrollWidth - vw));
  const shell = document.querySelector('.shell');
  const sideNav = document.querySelector('sbc-side-nav');
  const violations = [];
  if (pageOverflowPx > 1) {
    violations.push({ kind: 'page-overflow', selector: 'html', detail: 'scrollWidth overflow ' + pageOverflowPx + 'px' });
  }

  const collectRoots = (root, out) => {
    out.push(root);
    root.querySelectorAll('*').forEach((el) => { if (el.shadowRoot) collectRoots(el.shadowRoot, out); });
  };
  const roots = [];
  collectRoots(document, roots);

  const isVisible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  for (const root of roots) {
    root.querySelectorAll('button, a, input, select, [class*="card"]').forEach((el) => {
      if (!isVisible(el)) return;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (el.matches('[class*="card"]') && parseFloat(cs.opacity) === 0 && r.top < window.innerHeight) {
        violations.push({ kind: 'invisible-card', selector: el.tagName.toLowerCase(), detail: 'opacity:0 in viewport' });
      }
      const parent = el.parentElement;
      if (parent && cs.position !== 'fixed') {
        const pcs = getComputedStyle(parent);
        if (pcs.overflowX === 'hidden' || pcs.overflowX === 'clip') {
          const pr = parent.getBoundingClientRect();
          if (pr.width > 0 && (r.left < pr.left - 2 || r.right > pr.right + 2)) {
            violations.push({ kind: 'html-overflow', selector: el.tagName.toLowerCase(), detail: Math.round(r.right) + '>' + Math.round(pr.right) });
          }
        }
      }
    });

    root.querySelectorAll('svg').forEach((svg) => {
      if (!isVisible(svg)) return;
      const rects = Array.from(svg.querySelectorAll('rect')).map((rc) => rc.getBoundingClientRect()).filter((b) => b.width > 4 && b.height > 4);
      if (rects.length === 0) return;
      svg.querySelectorAll('text').forEach((txt) => {
        const tr = txt.getBoundingClientRect();
        if (tr.width <= 0 || tr.height <= 0) return;
        const cx = tr.left + tr.width / 2;
        const cy = tr.top + tr.height / 2;
        const host = rects.find((b) => cx >= b.left && cx <= b.right && cy >= b.top && cy <= b.bottom);
        if (host && (tr.left < host.left - 1 || tr.right > host.right + 1 || tr.top < host.top - 1 || tr.bottom > host.bottom + 1)) {
          violations.push({ kind: 'svg-text-overflow', selector: 'svg text', detail: (txt.textContent || '').trim().slice(0, 24) });
        }
      });
    });
  }

  return {
    layoutMode: shell?.getAttribute('data-layout-mode') || '',
    navChrome: shell?.getAttribute('data-nav-chrome') || '',
    sideNavLayout: sideNav?.getAttribute('layout') || '',
    pageOverflowPx,
    violations: violations.slice(0, 20),
  };
})()`;

/** Runs multi-viewport Display Matrix & element-level HTML/SVG box-containment checks over CDP. */
export async function runContainmentAudit(cdp: CdpClient): Promise<ReadonlyArray<ViewportContainmentReport>> {
  const reports: ViewportContainmentReport[] = [];

  for (const vp of AUDIT_VIEWPORTS) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: vp.width < 640,
    });
    await sleep(300);

    const evalRes = await cdp.send('Runtime.evaluate', { returnByValue: true, expression: CONTAINMENT_EVAL_EXPR });
    const raw = (evalRes.result as { value?: Omit<ViewportContainmentReport, 'viewport' | 'width' | 'height'> } | undefined)?.value;
    if (!raw) throw new Error(`Containment audit returned empty snapshot at ${vp.name}`);

    reports.push({ viewport: vp.name, width: vp.width, height: vp.height, ...raw });
  }

  return reports;
}
