import { getDefaultViewportReclaimer } from '../../core/viewportReclaimer.ts';
import { BaseElement, ensureShadowRoot, escapeHtml } from '../domUtils.ts';

/** Responsive image descriptor specifying base URL, breakpoint widths, sizes, and formats. */
export interface ResponsiveImageSource {
  src: string;
  widths?: ReadonlyArray<number>;
  sizes?: string;
  alt?: string;
  aspectRatio?: string;
  formats?: ReadonlyArray<'avif' | 'webp'>;
  /** Release decoded `<img>` textures when scrolled out of viewport band (default `true`). */
  reclaimOffscreen?: boolean;
}

export function buildSrcSet(baseSrc: string, widths: ReadonlyArray<number>, format?: string): string {
  const sep = baseSrc.includes('?') ? '&' : '?';
  return widths
    .map((w) => `${baseSrc}${sep}w=${w}${format ? `&fm=${format}` : ''} ${w}w`)
    .join(', ');
}

export class SbcResponsiveImage extends BaseElement {
  private _source: ResponsiveImageSource | null = null;
  private _visible = false;
  private _unobserve: (() => void) | null = null;

  static get observedAttributes(): string[] {
    return ['src', 'alt', 'sizes', 'aspect-ratio', 'reclaim-offscreen'];
  }

  set source(val: ResponsiveImageSource | null | undefined) {
    this._source = val ?? null;
    this.render();
  }

  connectedCallback(): void {
    this.setupReclaimer();
    this.render();
  }

  override disconnectedCallback(): void {
    this._unobserve?.();
    this._unobserve = null;
    super.disconnectedCallback();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  private shouldReclaim(): boolean {
    if (typeof this._source?.reclaimOffscreen === 'boolean') return this._source.reclaimOffscreen;
    return this.getAttribute('reclaim-offscreen') !== 'false';
  }

  private setupReclaimer(): void {
    this._unobserve?.();
    this._visible = typeof IntersectionObserver === 'undefined';

    const reclaimer = getDefaultViewportReclaimer();
    this._unobserve = reclaimer.observe(this, {
      onEnter: () => {
        if (this._visible) return;
        this._visible = true;
        this.render();
      },
      onLeave: () => {
        if (!this.shouldReclaim() || !this._visible) return;
        this._visible = false;
        this.teardownMediaElements();
        this.render();
      },
    });
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const src = this._source?.src || this.getAttribute('src') || '';
    const alt = this._source?.alt || this.getAttribute('alt') || '';
    const sizes = this._source?.sizes || this.getAttribute('sizes') || '(max-width: 768px) 100vw, 320px';

    const ratio = this._source?.aspectRatio || this.getAttribute('aspect-ratio') || '16 / 9';
    const widths = this._source?.widths?.length ? this._source.widths : [320, 640, 960, 1280];
    const formats = this._source?.formats ?? ['avif', 'webp'];

    const sourcesHtml =
      src && this._visible
        ? formats
            .map(
              (fmt) =>
                `<source type="image/${fmt}" srcset="${escapeHtml(buildSrcSet(src, widths, fmt))}" sizes="${escapeHtml(sizes)}" />`,
            )
            .join('')
        : '';

    root.innerHTML = `
      <style>
        .frame { display: block; width: 100%; aspect-ratio: ${escapeHtml(ratio)}; background: #1e293b; border-radius: 8px; overflow: hidden; }
        picture, img { display: block; width: 100%; height: 100%; object-fit: cover; }
      </style>
      <div class="frame">
        ${
          src && this._visible
            ? `<picture>
                ${sourcesHtml}
                <img src="${escapeHtml(src)}" srcset="${escapeHtml(buildSrcSet(src, widths))}" sizes="${escapeHtml(sizes)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" />
              </picture>`
            : `<div role="img" aria-label="${escapeHtml(alt || 'Loading image')}"></div>`
        }
      </div>
    `;
  }
}
