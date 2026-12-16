import type { SeoMetadataInput } from './seoMetadataManager.ts';

/** Inputs for rendering a complete SSR HTML document with `<base href>`, SEO tags, and hydration state. */
export interface SsrDocumentInput {
  readonly basePath: string;
  readonly lang?: string;
  readonly dir?: 'ltr' | 'rtl';
  readonly seo: SeoMetadataInput;
  readonly bodyHtml: string;
  readonly initialState?: Record<string, unknown>;
  readonly themeCss?: string;
  readonly scriptSrc?: string;
}

function escapeHtmlAttr(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function serializeInitialStateSafe(state: Record<string, unknown>): string {
  return JSON.stringify(state)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Node / Edge Server-Side Rendering (SSR) document emitter for `cx-web` SEO,
 * OpenGraph/JSON-LD metadata, `<base href>`, theme CSS variables, and
 * XSS-escaped `window.__OPENCLIENT_INITIAL_STATE__` hydration bootstrap.
 */
export function renderSsrDocument(input: SsrDocumentInput): string {
  const {
    basePath,
    lang = 'en-US',
    dir = 'ltr',
    seo,
    bodyHtml,
    initialState = {},
    themeCss = '',
    scriptSrc = './assets/index.js',
  } = input;

  const normalizedBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': seo.ogType === 'video.tv_show' ? 'TVSeries' : seo.ogType === 'video.other' ? 'VideoObject' : 'WebSite',
    name: seo.title,
    ...(seo.description ? { description: seo.description } : {}),
    ...(seo.canonicalUrl ? { url: seo.canonicalUrl } : {}),
    ...(seo.imageUrl ? { image: seo.imageUrl } : {}),
  }).replace(/</g, '\\u003c');

  return [
    '<!doctype html>',
    `<html lang="${escapeHtmlAttr(lang)}" dir="${escapeHtmlAttr(dir)}">`,
    '<head>',
    '  <meta charset="utf-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1" />',
    `  <base href="${escapeHtmlAttr(normalizedBase)}" />`,
    `  <title>${escapeHtmlAttr(seo.title)}</title>`,
    seo.description ? `  <meta name="description" content="${escapeHtmlAttr(seo.description)}" />` : '',
    seo.canonicalUrl ? `  <link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />` : '',
    `  <meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`,
    seo.description ? `  <meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />` : '',
    seo.imageUrl ? `  <meta property="og:image" content="${escapeHtmlAttr(seo.imageUrl)}" />` : '',
    `  <script type="application/ld+json">${jsonLd}</script>`,
    themeCss ? `  <style id="openclient-ssr-theme">${themeCss}</style>` : '',
    '</head>',
    '<body>',
    `  <div id="app">${bodyHtml}</div>`,
    `  <script>window.__OPENCLIENT_INITIAL_STATE__=${serializeInitialStateSafe(initialState)};</script>`,
    `  <script type="module" src="${escapeHtmlAttr(scriptSrc)}"></script>`,
    '</body>',
    '</html>',
  ].filter(Boolean).join('\n');
}
