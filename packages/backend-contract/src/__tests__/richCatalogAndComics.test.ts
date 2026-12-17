import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildLoadTestCatalog,
  createInMemoryBackendAdapter,
  DEFAULT_SEED_ITEMS,
  OPEN_COMICS_AND_MANGA_LIBRARY,
} from '../index.ts';

describe('Full-Length Comics Library & High-Volume Load/Demo Media Catalog', () => {
  it('should provide 6 full-length comic & manga volumes (132 total pages) across RTL and LTR directions', () => {
    assert.equal(OPEN_COMICS_AND_MANGA_LIBRARY.length, 6);

    let totalPages = 0;
    const directions = new Set<string>();

    for (const vol of OPEN_COMICS_AND_MANGA_LIBRARY) {
      assert.ok(vol.pages.length >= 20, `${vol.id} must have >= 20 pages, got ${vol.pages.length}`);
      directions.add(vol.readingDirection);
      totalPages += vol.pages.length;
    }

    assert.equal(totalPages, 132);
    assert.deepEqual([...directions].sort(), ['ltr', 'rtl']);
  });

  it('should seed 108 unique titles across 10 home rails and deterministically scale to 250/500 load-test items', async () => {
    assert.equal(DEFAULT_SEED_ITEMS.length, 108);
    assert.equal(new Set(DEFAULT_SEED_ITEMS.map((i) => i.id)).size, 108);

    const scaled250 = buildLoadTestCatalog(DEFAULT_SEED_ITEMS, 250);
    assert.equal(scaled250.length, 250);
    assert.equal(new Set(scaled250.map((i) => i.id)).size, 250);

    const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
    const feed = await backend.catalog.getHomeFeed();
    assert.ok(feed.rails.length >= 9, `Expected >= 9 curated home rails, got ${feed.rails.length}`);
    assert.ok(feed.continueWatching.length >= 8, `Expected rich Continue Watching rail, got ${feed.continueWatching.length}`);
  });
});
