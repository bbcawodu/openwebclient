import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import {
  SBC_DESIGN_TOKENS,
  SbcConfirmDialog,
  SbcEmptyState,
  createI18n,
  createLogger,
  createStreamKeepAlivePlugin,
  createWatchHistoryPlugin,
  mockMediaItem,
  normalizeCatalogItem,
  quarantineCorruptCatalogItems,
  renderDesignTokenCssBlock,
  setComponentTranslator,
  tComponent,
} from '../../../../dist-lib/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('RFC-001 Deep Semantic Compliance (Logger, Quarantine, Tokens, i18n, Factory Permutations)', () => {
  let logs: Array<{ scope: string; level: string; message: string }>;
  let sut: ReturnType<typeof createLogger>;

  beforeEach(() => {
    logs = [];
    sut = createLogger({
      scope: 'rfc001',
      minLevel: 'debug',
      sinks: [
        (entry) => logs.push(entry),
        () => { throw new Error('broken sink must be isolated'); },
      ],
    });
    setComponentTranslator(null);
  });

  it('isolates failing log sinks and supports scoped child loggers (RFC-001 §8.2/§8.4)', () => {
    const child = sut.child('backend');
    child.warn('quarantined item', { id: 'bad-1' });
    child.error('all corrupt', { count: 2 });
    assert.equal(logs.length, 2);
    assert.equal(logs[0]?.scope, 'rfc001:backend');
    assert.equal(logs[0]?.level, 'warn');
    assert.equal(logs[1]?.level, 'error');
    assert.equal(child.getHistory().length, 2);
  });

  it('heals missing metadata, quarantines corrupt items, and emits loud error when all entries are corrupt (RFC-001 §8.4)', () => {
    const valid = mockMediaItem({ id: 'ep-1', title: 'Healthy Episode' });
    const missingTitle = { id: 'ep-2', kind: 'EPISODE' };
    const missingId = { title: 'No ID' };

    const res = quarantineCorruptCatalogItems([valid, missingTitle, missingId, null], sut);
    assert.equal(res.items.length, 2);
    assert.equal(res.items[0]?.title, 'Healthy Episode');
    assert.equal(res.items[1]?.title, 'Untitled (ep-2)');
    assert.equal(res.healedCount, 1);
    assert.equal(res.quarantinedCount, 2);
    assert.equal(res.allCorrupt, false);

    const single = normalizeCatalogItem({ id: 'ok-9' }, sut);
    assert.equal(single.healed, true);
    assert.equal(single.item?.rating, 'NR');

    const allBad = quarantineCorruptCatalogItems([null, {}, { id: '   ' }], sut);
    assert.equal(allBad.allCorrupt, true);
    assert.ok(logs.some((e) => e.level === 'error' && e.message.includes('ALL CATALOG ITEMS CORRUPTED ERROR')));
  });

  it('wires CSS custom-property design tokens and live i18n translation into Web Components', () => {
    assert.ok(SBC_DESIGN_TOKENS.surface.includes('--sbc-surface'));
    assert.ok(renderDesignTokenCssBlock().includes('--sbc-primary'));

    const i18n = createI18n({
      locale: 'es-419',
      dictionaries: {
        'es-419': {
          'empty.title': 'Sin elementos',
          'confirm.ok': 'Confirmar',
          'confirm.cancel': 'Cancelar',
        },
      },
    });
    setComponentTranslator((k, p) => i18n.t(k, p));
    assert.equal(tComponent('empty.title', 'Nothing here yet'), 'Sin elementos');

    const empty = mountComponent(SbcEmptyState);
    assert.ok(empty.root.innerHTML.includes('Sin elementos'));
    assert.ok(empty.root.innerHTML.includes('var(--sbc-surface'));

    const dialog = mountComponent(SbcConfirmDialog);
    assert.ok(dialog.root.innerHTML.includes('Confirmar'));
    assert.ok(dialog.root.innerHTML.includes('Cancelar'));
    setComponentTranslator(null);
  });

  it('enforces Tier-A TypeError validation across omitted required factory config keys (RFC-001 §8.2/§10.3)', () => {
    assert.throws(() => Reflect.apply(createWatchHistoryPlugin, undefined, [{}]), TypeError);
    assert.throws(() => Reflect.apply(createStreamKeepAlivePlugin, undefined, [{}]), TypeError);
  });
});
