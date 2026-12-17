import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SbcBookReader,
  buildStoredZipArchive,
  decodeBookArchive,
  decodeCbzArchive,
  decodeEpubArchive,
  decodePdfDocument,
  parseZipArchive,
  runA11yAudit,
} from '../../../../dist-lib/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('Binary Book Decoders (CBZ / EPUB / PDF) & Shadow-DOM WCAG Audit', () => {
  it('decodes .cbz archives in natural numeric order, blocks ZIP-slip, and revokes ObjectURLs on disconnect', async () => {
    const cbz = buildStoredZipArchive([
      { name: 'ch1/page-10.jpg', data: new Uint8Array([0xff, 0xd8, 0x0a, 0xff, 0xd9]) },
      { name: 'ch1/page-2.jpg', data: new Uint8Array([0xff, 0xd8, 0x02, 0xff, 0xd9]) },
      { name: 'ch1/page-1.png', data: new Uint8Array([0x89, 0x50, 0x4e, 0x47]) },
      { name: 'notes.txt', data: 'ignored' },
    ]);

    const activeUrls = new Set();
    let seq = 0;
    const urlApi = {
      createObjectURL() {
        const u = `blob:cbz-${seq += 1}`;
        activeUrls.add(u);
        return u;
      },
      revokeObjectURL(u: string) {
        activeUrls.delete(u);
      },
    };

    const decoded = await decodeCbzArchive(cbz, { title: 'Manga Vol. 1', urlApi });
    assert.equal(decoded.state.format, 'cbz');
    assert.deepEqual(
      decoded.state.pages.map((p) => p.chapterTitle),
      ['ch1/page-1.png', 'ch1/page-2.jpg', 'ch1/page-10.jpg'],
    );
    assert.equal(activeUrls.size, 3);
    decoded.revoke();
    assert.equal(activeUrls.size, 0);

    assert.throws(() => buildStoredZipArchive([{ name: '../evil.jpg', data: 'x' }]), /Unsafe ZIP/);

    const mounted = mountComponent(SbcBookReader);
    const events: Array<{ format?: string }> = [];
    mounted.el.addEventListener('sbc-reader-loaded', (e: Event) => {
      const detail: unknown = Reflect.get(e, 'detail');
      if (detail && typeof detail === 'object') {
        const format = Reflect.get(detail, 'format');
        events.push({ format: typeof format === 'string' ? format : undefined });
      }
    });
    const state = await mounted.el.loadArchive(cbz, { title: 'Manga Vol. 1', urlApi });
    assert.equal(state.pages.length, 3);
    assert.equal(events.length, 1);
    assert.equal(events[0]?.format, 'cbz');
    assert.equal(activeUrls.size, 3);
    mounted.el.disconnectedCallback();
    assert.equal(activeUrls.size, 0, 'SbcBookReader disconnectedCallback must revoke CBZ ObjectURLs');
  });

  it('decodes .epub archives via container.xml + OPF spine and supports DI epubjsAdapter', async () => {
    const epub = buildStoredZipArchive([
      {
        name: 'META-INF/container.xml',
        data: '<container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>',
      },
      {
        name: 'OEBPS/content.opf',
        data: `<package><metadata><dc:title>OpenClient Chronicles</dc:title></metadata>
          <manifest>
            <item id="c1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
            <item id="c2" href="ch2.xhtml" media-type="application/xhtml+xml"/>
          </manifest>
          <spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>`,
      },
      {
        name: 'OEBPS/ch1.xhtml',
        data: '<html><head><title>Prologue</title></head><body><script>alert(1)</script><p>First chapter text.</p></body></html>',
      },
      {
        name: 'OEBPS/ch2.xhtml',
        data: '<html><body><h1>Chapter 2</h1><p>Second chapter text.</p></body></html>',
      },
    ]);

    const zip = await parseZipArchive(epub);
    assert.equal(zip.entries.length, 4);

    const decoded = await decodeBookArchive(epub);
    assert.equal(decoded.state.format, 'epub');
    assert.equal(decoded.state.title, 'OpenClient Chronicles');
    assert.equal(decoded.state.pages.length, 2);
    assert.equal(decoded.state.pages[0]?.chapterTitle, 'Prologue');
    assert.doesNotMatch(decoded.state.pages[0]?.text ?? '', /alert/);
    assert.match(decoded.state.pages[1]?.text ?? '', /Second chapter text/);

    const custom = await decodeEpubArchive(epub, {
      epubjsAdapter: {
        async decode(_bytes, title) {
          return { title: title || 'DI EPUB', format: 'epub', pages: [{ index: 0, text: 'Rendered via epubjs' }], currentPage: 0 };
        },
      },
    });
    assert.equal(custom.state.pages[0]?.text, 'Rendered via epubjs');
  });

  it('decodes .pdf text streams, validates %PDF- magic, and supports DI pdfjsAdapter', async () => {
    const pdfBytes = new TextEncoder().encode(
      '%PDF-1.4\n1 0 obj << /Type /Page >> BT (Hello OpenClient PDF) Tj ET endobj\n2 0 obj << /Type /Page >> BT (Page Two Content) Tj ET endobj\n%%EOF',
    );
    const decoded = await decodeBookArchive(pdfBytes, { title: 'Spec PDF' });
    assert.equal(decoded.state.format, 'pdf');
    assert.equal(decoded.state.pages.length, 2);
    assert.equal(decoded.state.pages[0]?.text, 'Hello OpenClient PDF');
    assert.equal(decoded.state.pages[1]?.text, 'Page Two Content');

    await assert.rejects(
      () => decodePdfDocument(new TextEncoder().encode('NOT-A-PDF')),
      /missing %PDF- magic header/,
    );

    const viaAdapter = await decodePdfDocument(pdfBytes, {
      pdfjsAdapter: {
        async decode() {
          return { title: 'DI PDF', format: 'pdf', pages: [{ index: 0, text: 'Rendered via pdf.js' }], currentPage: 0 };
        },
      },
    });
    assert.equal(viaAdapter.state.pages[0]?.text, 'Rendered via pdf.js');
  });

  it('traverses nested Shadow DOM roots in runA11yAudit and scopes duplicate-id checks per root', () => {
    interface MockA11yRoot {
      querySelectorAll: () => MockA11yNode[];
    }
    interface MockA11yNode {
      tagName: string;
      id: string;
      textContent: string;
      shadowRoot: MockA11yRoot | null;
      getAttribute: (name: string) => string | null;
    }
    const mkNode = (
      tagName: string,
      attrs: Record<string, string> = {},
      textContent = '',
      shadowRoot: MockA11yRoot | null = null,
    ): MockA11yNode => ({
      tagName,
      id: attrs['id'] || '',
      textContent,
      shadowRoot,
      getAttribute: (name: string) => (Object.prototype.hasOwnProperty.call(attrs, name) ? (attrs[name] ?? null) : null),
    });

    const shadowGood = {
      querySelectorAll: () => [
        mkNode('button', { id: 'ok-btn' }, 'Play'),
        mkNode('img', { alt: 'Poster' }),
      ],
    };
    const shadowBad = {
      querySelectorAll: () => [
        mkNode('button', { id: 'ok-btn' }, 'Details'), // Same id in different ShadowRoot is valid
        mkNode('img', {}), // Missing alt!
      ],
    };

    const docWithViolation = {
      querySelectorAll: () => [
        mkNode('main', {}),
        mkNode('sbc-card', {}, '', shadowGood),
        mkNode('sbc-hero', {}, '', shadowBad),
      ],
    };
    const badReport = runA11yAudit(docWithViolation, { requireMainLandmark: true, includeShadowDom: true });
    assert.equal(badReport.passed, false);
    assert.equal(badReport.shadowRootsVisited, 2);
    assert.equal(badReport.violations.length, 1);
    assert.equal(badReport.violations[0]?.rule, 'img-alt');
    assert.match(badReport.violations[0]?.selector ?? '', /sbc-hero::shadow\/img/);

    const cleanDoc = {
      querySelectorAll: () => [
        mkNode('main', {}),
        mkNode('sbc-card', {}, '', shadowGood),
      ],
    };
    const cleanReport = runA11yAudit(cleanDoc, { requireMainLandmark: true, includeShadowDom: true });
    assert.equal(cleanReport.passed, true);
    assert.equal(cleanReport.shadowRootsVisited, 1);
  });
});
