import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { applyVirtualKeyToQuery } from '@openwebclient/ui-catalog/discovery/SbcSearchView';
import { syncStatusAndButtons, syncTimeline } from '@openwebclient/ui-player/playerViewSync';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKAGES_DIR = path.resolve(__dirname, '..', '..', '..');

async function collectComponentJsFiles(packagesRoot: string): Promise<string[]> {
  const entries = await fs.readdir(packagesRoot, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('ui-')) continue;
    const uiSrc = path.join(packagesRoot, entry.name, 'src');
    const stack: string[] = [uiSrc];
    while (stack.length > 0) {
      const cur = stack.pop();
      if (!cur) continue;
      for (const child of await fs.readdir(cur, { withFileTypes: true })) {
        if (child.name === '__tests__') continue;
        const full = path.join(cur, child.name);
        if (child.isDirectory()) stack.push(full);
        else if (child.name.endsWith('.ts')) files.push(full);
      }
    }
  }
  return files;
}

describe('RFC-001 Component Modularity & Helper Invariants', () => {
  it('enforces at most one component class per file and zero vendor branding', async () => {
    const files = await collectComponentJsFiles(PACKAGES_DIR);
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
    Reflect.apply(syncStatusAndButtons, null, [els, {
      status: 'playing',
      item: { title: 'Test Episode' },
      playMethod: 'DirectPlay',
      playbackRate: 1.25,
    }]);
    assert.equal(els.btnPlay.textContent, 'Pause');
    assert.equal(els.title.textContent, 'Test Episode');

    Reflect.apply(syncTimeline, null, [els, { positionSec: 30, durationSec: 120 }]);
    assert.equal(els.timeCurrent.textContent, '00:30');
    assert.equal(els.timeDuration.textContent, '02:00');
  });
});
