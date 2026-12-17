import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeReaderStep,
  renderReaderPagesHtml,
  resolveStageKeyCommand,
  SbcBookReader,
  type BookReaderState,
} from '../index.ts';

function makeState(overrides: Partial<BookReaderState> = {}): BookReaderState {
  return {
    title: 'Iron Fist Dojo #1',
    format: 'cbz',
    readingDirection: 'rtl',
    readingMode: 'single',
    currentPage: 2,
    zoomPct: 100,
    pages: Array.from({ length: 24 }, (_, idx) => ({
      index: idx,
      chapterTitle: `Page ${idx + 1}`,
      text: `Panel text ${idx + 1}`,
    })),
    ...overrides,
  };
}

describe('SbcBookReader LRUD Navigation & Spread Helpers', () => {
  it('should turn pages in RTL manga direction on ArrowLeft/ArrowRight and let ArrowUp bubble to toolbar', () => {
    const rtl = makeState({ readingDirection: 'rtl', currentPage: 2 });

    assert.deepEqual(resolveStageKeyCommand('ArrowLeft', rtl), { kind: 'page', nextPage: 3 });
    assert.deepEqual(resolveStageKeyCommand('ArrowRight', rtl), { kind: 'page', nextPage: 1 });
    assert.deepEqual(resolveStageKeyCommand('Enter', rtl), { kind: 'page', nextPage: 3 });
    assert.deepEqual(resolveStageKeyCommand('Home', rtl), { kind: 'page', nextPage: 0 });
    assert.deepEqual(resolveStageKeyCommand('End', rtl), { kind: 'page', nextPage: 23 });
    assert.deepEqual(resolveStageKeyCommand('+', rtl), { kind: 'zoom', zoomPct: 115 });
    assert.deepEqual(resolveStageKeyCommand('-', rtl), { kind: 'zoom', zoomPct: 85 });
    assert.equal(resolveStageKeyCommand('ArrowUp', rtl), null);
    assert.equal(resolveStageKeyCommand('ArrowDown', rtl), null);
  });

  it('should turn pages in LTR comic direction and advance by 2 pages in spread mode', () => {
    const ltrSpread = makeState({ readingDirection: 'ltr', readingMode: 'spread', currentPage: 4 });

    assert.deepEqual(resolveStageKeyCommand('ArrowRight', ltrSpread), { kind: 'page', nextPage: 6 });
    assert.deepEqual(resolveStageKeyCommand('ArrowLeft', ltrSpread), { kind: 'page', nextPage: 2 });
    assert.equal(computeReaderStep(23, 24, 1, 'spread'), 23);
    assert.equal(computeReaderStep(1, 24, -1, 'spread'), 0);
  });

  it('should render two-page spread sheets in RTL order for manga and LTR order for western comics', () => {
    const pages = makeState().pages;
    const rtlHtml = renderReaderPagesHtml(pages, 0, 'spread', 'rtl');
    const ltrHtml = renderReaderPagesHtml(pages, 0, 'spread', 'ltr');

    assert.ok(rtlHtml.indexOf('Page 2') < rtlHtml.indexOf('Page 1'), 'RTL spread should place next page on the left');
    assert.ok(ltrHtml.indexOf('Page 1') < ltrHtml.indexOf('Page 2'), 'LTR spread should place first page on the left');
  });

  it('should instantiate SbcBookReader cleanly with default state and update bookState deterministically', () => {
    const reader = new SbcBookReader();
    reader.bookState = makeState({ currentPage: 5, readingDirection: 'rtl' });

    assert.equal(reader.bookState.currentPage, 5);
    assert.equal(reader.bookState.readingDirection, 'rtl');
    assert.equal(reader.bookState.pages.length, 24);
  });
});
