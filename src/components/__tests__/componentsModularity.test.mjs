import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { applyVirtualKeyToQuery } from '../discovery/SbcSearchView.js';
import { escapeHtml } from '../domUtils.js';
import { DEFAULT_PLAYER_STATE } from '../video-player/constants.js';
import { syncBanners, syncTimeline } from '../video-player/playerViewSync.js';

const COMPONENTS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

async function listJsFiles(dir) {
  const results = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '__tests__') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await listJsFiles(full)));
    } else if (entry.name.endsWith('.js')) {
      results.push(full);
    }
  }
  return results;
}

test('RFC-001 modularity invariant: every file in src/components defines at most one component class and contains zero vendor copy', async () => {
  const files = await listJsFiles(COMPONENTS_DIR);
  assert.ok(files.length >= 25, `Expected >= 25 modular component files, got ${files.length}`);

  for (const file of files) {
    const src = await fs.readFile(file, 'utf8');
    const rel = path.relative(COMPONENTS_DIR, file);
    const classMatches = src.match(/export\s+class\s+\w+/g) || [];
    assert.ok(
      classMatches.length <= 1,
      `${rel} defines ${classMatches.length} exported classes (${classMatches.join(', ')}); RFC-001 allows at most 1 per file`,
    );
    assert.equal(
      /jellyfin|hulu|netflix/i.test(src),
      false,
      `${rel} contains vendor-specific string violating RFC-001 §4.1`,
    );
  }
});

test('pure component helpers (escapeHtml, applyVirtualKeyToQuery, playerViewSync) operate deterministically', () => {
  assert.equal(escapeHtml('<script>"a&b"</script>'), '&lt;script&gt;&quot;a&amp;b&quot;&lt;/script&gt;');
  assert.equal(applyVirtualKeyToQuery('abc', 'D'), 'abcD');
  assert.equal(applyVirtualKeyToQuery('abc', 'SPACE'), 'abc ');
  assert.equal(applyVirtualKeyToQuery('abc', 'BACKSPACE'), 'ab');
  assert.equal(applyVirtualKeyToQuery('abc', 'CLEAR'), '');

  const els = {
    timeCurrent: { textContent: '' },
    timeDuration: { textContent: '' },
    scrubber: { max: '', value: '' },
    adBanner: { style: { display: '' }, textContent: '' },
    upNextBanner: { style: { display: '' } },
    upNextText: { textContent: '' },
    errBanner: { style: { display: '' }, textContent: '' },
  };
  syncTimeline(els, { ...DEFAULT_PLAYER_STATE, positionSec: 65, durationSec: 300 });
  assert.equal(els.timeCurrent.textContent, '01:05');
  assert.equal(els.timeDuration.textContent, '05:00');
  assert.equal(els.scrubber.value, '65');

  syncBanners(els, { ...DEFAULT_PLAYER_STATE, activeAdBreak: { remainingSec: 12 } }, 'Decode stalled');
  assert.equal(els.adBanner.style.display, 'flex');
  assert.equal(els.errBanner.style.display, 'flex');
  assert.match(els.errBanner.textContent, /Decode stalled/);
});
