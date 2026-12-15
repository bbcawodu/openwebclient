import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from '../../../dist-lib/components/domUtils.js';
import { applyVirtualKeyToQuery } from '../../../dist-lib/components/discovery/SbcSearchView.js';
import { syncStatusAndButtons, syncTimeline } from '../../../dist-lib/components/video-player/playerViewSync.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COMPONENTS_DIR = path.resolve(__dirname, '..');

async function collectComponentJsFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === '__tests__') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectComponentJsFiles(full)));
    } else if (entry.name.endsWith('.ts')) {
      files.push(full);
    }
  }
  return files;
}

describe('RFC-001 Component Modularity & Helper Invariants', () => {
  it('enforces at most one component class per file and zero vendor branding', async () => {
    const files = await collectComponentJsFiles(COMPONENTS_DIR);
    assert.ok(files.length >= 26, 'Expected at least 26 component source modules');

    const forbiddenVendorRegex = /\b(netflix|hulu|disney\+)\b/i;
    for (const file of files) {
      const content = await fs.readFile(file, 'utf8');
      const classMatches = content.match(/\bexport\s+class\s+Sbc[A-Za-z0-9_]+\b/g) || [];
      assert.ok(classMatches.length <= 1, `Multiple classes in ${file}`);
      assert.equal(forbiddenVendorRegex.test(content), false, `Vendor copy in ${file}`);
    }
  });

  it('keeps pure component helpers deterministic (escapeHtml, virtual keyboard, playerViewSync)', () => {
    assert.equal(escapeHtml('<script>"&"'), '&lt;script&gt;&quot;&amp;&quot;');
    assert.equal(applyVirtualKeyToQuery('AB', 'C'), 'ABC');
    assert.equal(applyVirtualKeyToQuery('ABC', 'SPACE'), 'ABC ');
    assert.equal(applyVirtualKeyToQuery('ABC', 'BACKSPACE'), 'AB');
    assert.equal(applyVirtualKeyToQuery('ABC', 'CLEAR'), '');

    const els = {
      title: { textContent: '' },
      pill: { textContent: '', className: '' },
      btnPlay: { textContent: '' },
      selRate: { value: '1' },
      btnSkip: { style: {}, textContent: '' },
      timeCurrent: { textContent: '' },
      timeDuration: { textContent: '' },
      scrubber: { max: '100', value: '0' },
    };
    syncStatusAndButtons(els, {
      status: 'playing',
      item: { title: 'Test Episode' },
      playMethod: 'DirectPlay',
      playbackRate: 1.25,
    });
    assert.equal(els.btnPlay.textContent, 'Pause');
    assert.equal(els.title.textContent, 'Test Episode');

    syncTimeline(els, { positionSec: 30, durationSec: 120 });
    assert.equal(els.timeCurrent.textContent, '00:30');
    assert.equal(els.timeDuration.textContent, '02:00');
  });
});
