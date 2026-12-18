import type { SduiResolvedSection, SduiResolveResult } from '@openwebclient/core';
import { emitComponentEvent, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import {
  SDUI_FORWARDED_EVENTS,
  SDUI_PAGE_STYLES,
  applySanitizedPropsToElement,
  matchSectionAction,
} from './sduiAllowlist.ts';

function wireSectionActions(
  host: HTMLElement,
  childEl: Element,
  section: SduiResolvedSection,
  tagName: string,
): void {
  if (Object.keys(section.actions).length === 0 || typeof childEl.addEventListener !== 'function') return;

  for (const eventName of SDUI_FORWARDED_EVENTS) {
    childEl.addEventListener(eventName, (ev: Event) => {
      const detail = 'detail' in ev ? (ev as CustomEvent).detail : undefined;
      const matched = matchSectionAction(section, detail);
      if (!matched) return;

      emitComponentEvent(host, 'sbc-sdui-action', {
        sectionId: section.id,
        componentType: section.componentType,
        tagName,
        actionKey: matched.actionKey,
        action: matched.action,
        sourceEventType: ev.type,
        sourceDetail: detail ?? null,
      });
    });
  }
}

/** Mounts resolved allowlisted SDUI sections into a ShadowRoot using DOM APIs or SSR-safe fallback markup. */
export function mountSduiShadowRoot(
  host: HTMLElement,
  root: ShadowRoot,
  result: SduiResolveResult,
  allowlist: Readonly<Record<string, string>>,
): void {
  const ownerDoc = host.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
  if (!ownerDoc || typeof ownerDoc.createElement !== 'function' || typeof root.appendChild !== 'function') {
    const sectionsHtml = result.sections
      .map((section) => {
        const tag = allowlist[section.componentType];
        if (!tag) return '';

        const fallbackAttr = section.usedFallback ? ' data-sdui-fallback="true"' : '';
        const armAttr = section.appliedVariantArm ? ` data-sdui-arm="${escapeHtml(section.appliedVariantArm)}"` : '';
        return `<section class="sdui-section" data-sdui-section-id="${escapeHtml(section.id)}" data-sdui-component="${escapeHtml(section.componentType)}" data-focus-group="sdui-${escapeHtml(section.id)}"${fallbackAttr}${armAttr}><${tag}></${tag}></section>`;
      })
      .join('');

    root.innerHTML = `<style>${SDUI_PAGE_STYLES}</style><div class="sdui-page" data-layout-id="${escapeHtml(result.layoutId)}" data-etag="${escapeHtml(result.etag)}">${sectionsHtml}</div>`;
    return;
  }

  while (root.firstChild) root.removeChild(root.firstChild);

  const styleEl = ownerDoc.createElement('style');
  styleEl.textContent = SDUI_PAGE_STYLES;
  root.appendChild(styleEl);

  const pageEl = ownerDoc.createElement('div');
  pageEl.setAttribute('class', 'sdui-page');
  pageEl.setAttribute('data-layout-id', result.layoutId);
  pageEl.setAttribute('data-etag', result.etag);

  for (const section of result.sections) {
    const resolvedTag = allowlist[section.componentType];
    if (!resolvedTag) continue;

    const wrapper = ownerDoc.createElement('section');
    wrapper.setAttribute('class', 'sdui-section');
    wrapper.setAttribute('data-sdui-section-id', section.id);
    wrapper.setAttribute('data-sdui-component', section.componentType);
    wrapper.setAttribute('data-focus-group', `sdui-${section.id}`);

    if (section.usedFallback) wrapper.setAttribute('data-sdui-fallback', 'true');
    if (section.appliedVariantArm) wrapper.setAttribute('data-sdui-arm', section.appliedVariantArm);

    const childEl = ownerDoc.createElement(resolvedTag);
    applySanitizedPropsToElement(childEl, section.props);
    wireSectionActions(host, childEl, section, resolvedTag);

    wrapper.appendChild(childEl);
    pageEl.appendChild(wrapper);
  }

  root.appendChild(pageEl);
}
