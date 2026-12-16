/** Page title, description, canonical URL, OpenGraph, and JSON-LD inputs for SEO rendering. */
export interface SeoMetadataInput {
  title: string;
  description?: string;
  canonicalUrl?: string;
  imageUrl?: string;
  ogType?: 'website' | 'video.other' | 'video.episode' | 'video.tv_show';
  jsonLd?: Record<string, unknown> | null;
}

/** Minimal `document` and `<head>` DOM subset mutated by `createSeoMetadataManager`. */
export interface HeadDocumentLike {
  title: string;
  head?: {
    querySelector?(selector: string): { setAttribute(name: string, val: string): void; textContent: string | null } | null;
    appendChild?(node: unknown): void;
  } | null;
  createElement?(tag: string): { setAttribute(name: string, val: string): void; textContent: string | null };
}

/** Runtime head-tag updater and SSR HTML renderer for OpenGraph, canonical, and JSON-LD metadata. */
export interface SeoMetadataManager {
  apply(meta: SeoMetadataInput): SeoMetadataInput;
  renderHeadHtml(meta: SeoMetadataInput): string;
  getCurrent(): SeoMetadataInput | null;
}

function escapeAttr(val: string): string {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * SSR & client-side SEO metadata manager updating `<title>`, OpenGraph/Twitter meta tags,
 * canonical links, and JSON-LD structured media schemas cleanly.
 */
export function createSeoMetadataManager(options: {
  siteName?: string;
  doc?: HeadDocumentLike | null;
} = {}): SeoMetadataManager {
  const { siteName = 'OpenClient Media' } = options;
  const doc =
    options.doc !== undefined
      ? options.doc
      : typeof document !== 'undefined'
        ? (document as unknown as HeadDocumentLike)
        : null;

  let current: SeoMetadataInput | null = null;

  function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
    if (!doc?.head?.querySelector || !doc.createElement || !doc.head.appendChild) return;
    const selector = `meta[${attr}="${key}"]`;
    let el = doc.head.querySelector(selector);
    if (!el) {
      el = doc.createElement('meta');
      el.setAttribute(attr, key);
      doc.head.appendChild(el);
    }
    el.setAttribute('content', content);
  }

  function apply(meta: SeoMetadataInput): SeoMetadataInput {
    const fullTitle = meta.title.includes(siteName) ? meta.title : `${meta.title} · ${siteName}`;
    current = { ...meta, title: fullTitle };

    if (doc) {
      doc.title = fullTitle;
      if (meta.description) {
        upsertMeta('name', 'description', meta.description);
        upsertMeta('property', 'og:description', meta.description);
      }

      upsertMeta('property', 'og:title', fullTitle);
      upsertMeta('property', 'og:type', meta.ogType || 'website');
      if (meta.imageUrl) upsertMeta('property', 'og:image', meta.imageUrl);

      if (meta.canonicalUrl && doc.head?.querySelector && doc.createElement && doc.head.appendChild) {
        let link = doc.head.querySelector('link[rel="canonical"]');
        if (!link) {
          link = doc.createElement('link');
          link.setAttribute('rel', 'canonical');
          doc.head.appendChild(link);
        }
        link.setAttribute('href', meta.canonicalUrl);
      }
    }

    return { ...current };
  }

  function renderHeadHtml(meta: SeoMetadataInput): string {
    const fullTitle = meta.title.includes(siteName) ? meta.title : `${meta.title} · ${siteName}`;
    const tags = [
      `<title>${escapeAttr(fullTitle)}</title>`,
      `<meta property="og:title" content="${escapeAttr(fullTitle)}" />`,
      `<meta property="og:type" content="${escapeAttr(meta.ogType || 'website')}" />`,
    ];

    if (meta.description) {
      tags.push(`<meta name="description" content="${escapeAttr(meta.description)}" />`);
      tags.push(`<meta property="og:description" content="${escapeAttr(meta.description)}" />`);
    }
    if (meta.imageUrl) tags.push(`<meta property="og:image" content="${escapeAttr(meta.imageUrl)}" />`);
    if (meta.canonicalUrl) tags.push(`<link rel="canonical" href="${escapeAttr(meta.canonicalUrl)}" />`);

    if (meta.jsonLd) {
      const safeJson = JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c');
      tags.push(`<script type="application/ld+json">${safeJson}</script>`);
    }

    return tags.join('\n');
  }

  return Object.freeze({
    apply,
    renderHeadHtml,
    getCurrent: () => (current ? { ...current } : null),
  });
}
