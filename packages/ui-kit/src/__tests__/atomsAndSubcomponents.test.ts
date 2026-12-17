import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  COMPONENT_REGISTRY,
  SbcAvatarPicker,
  SbcBackdropPicker,
  SbcBadge,
  SbcConfirmDialog,
  SbcContentRatingBug,
  SbcEmptyState,
  SbcLiveBadge,
  SbcMediaCard,
  SbcPaginationBar,
  SbcProgressBar,
  SbcQosHud,
  SbcQrCode,
  SbcSideNav,
  SbcSkipButton,
  SbcSpinner,
  computeProgressPercent,
} from '../../../../dist-lib/components/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('Modular Atomic UI & Composable Player/Profile Sub-Components', () => {
  it('renders all 8 atomic micro-components and emits clean CustomEvents', () => {
    assert.equal(computeProgressPercent(25, 100), 25);
    assert.equal(computeProgressPercent(150, 100), 100);
    assert.equal(computeProgressPercent(10, 0), 0);

    const badge = mountComponent(SbcBadge, { attrs: { label: '4K HDR', tone: 'info' } });
    assert.ok(badge.root.innerHTML.includes('4K HDR'));

    const progress = mountComponent(SbcProgressBar, {
      attrs: { value: '45', max: '100', label: 'Watch progress' },
    });
    assert.ok(progress.root.innerHTML.includes('width: 45%'));

    const spinner = mountComponent(SbcSpinner, { attrs: { label: 'Buffering...', size: 'lg' } });
    assert.ok(spinner.root.innerHTML.includes('Buffering...'));

    const empty = mountComponent(SbcEmptyState, {
      attrs: { title: 'No Downloads', 'action-label': 'Browse' },
    });
    empty.root.querySelector('button[data-action="cta"]')?.click();
    assert.equal(empty.dispatched[0]?.type, 'sbc-empty-action');

    const qr = mountComponent(SbcQrCode, {
      attrs: { value: 'https://pair.example.com/1234', size: '128', caption: 'Scan to pair' },
    });
    assert.ok(qr.root.innerHTML.includes('<svg'));
    assert.ok(qr.root.innerHTML.includes('Scan to pair'));

    const card = mountComponent(SbcMediaCard, {
      props: { item: { id: 'ep-7', title: 'Episode 7', kind: 'EPISODE', rating: 'TV-14', progressPct: 60 } },
    });
    card.root.querySelector('button.card')?.click();
    assert.equal(card.dispatched[0]?.type, 'sbc-card-select');
    assert.equal(card.dispatched[0]?.detail.id, 'ep-7');

    const pager = mountComponent(SbcPaginationBar, { attrs: { page: '0', 'total-pages': '3' } });
    pager.root.querySelector('button[data-dir="next"]')?.click();
    assert.deepEqual(pager.dispatched[0]?.detail, { page: 1, totalPages: 3 });

    const confirm = mountComponent(SbcConfirmDialog, { attrs: { prompt: 'Delete item?', tone: 'danger' } });
    confirm.root.querySelector('button[data-action="confirm"]')?.click();
    assert.equal(confirm.dispatched[0]?.type, 'sbc-confirm');
  });

  it('renders standalone player & profile sub-components cleanly (47 total registered components)', () => {
    const ratingBug = mountComponent(SbcContentRatingBug, {
      attrs: { rating: 'TV-14', advisory: 'Action Violence' },
    });
    assert.ok(ratingBug.root.innerHTML.includes('Rated TV-14'));

    const liveBadge = mountComponent(SbcLiveBadge, { attrs: { live: 'true', 'behind-sec': '25' } });
    assert.ok(liveBadge.root.innerHTML.includes('BEHIND LIVE'));
    liveBadge.root.querySelector('button[data-action="jump-live"]')?.click();
    assert.equal(liveBadge.dispatched[0]?.type, 'sbc-jump-live');

    const skipBtn = mountComponent(SbcSkipButton, {
      attrs: { label: 'Skip Intro', 'segment-type': 'intro' },
    });
    skipBtn.root.querySelector('button[data-action="skip"]')?.click();
    assert.equal(skipBtn.dispatched[0]?.type, 'sbc-skip-segment');

    const qos = mountComponent(SbcQosHud, {
      props: { metrics: { playMethod: 'DirectPlay', bitrateKbps: 8400, bufferSec: 18.5, droppedFrames: 0, stalls: 0 } },
    });
    assert.ok(qos.root.innerHTML.includes('8400 kbps'));

    const avPicker = mountComponent(SbcAvatarPicker);
    avPicker.root.querySelectorAll('button[data-avatar]')[1]?.click();
    assert.equal(avPicker.dispatched[0]?.type, 'sbc-avatar-select');

    const bgPicker = mountComponent(SbcBackdropPicker);
    bgPicker.root.querySelectorAll('button[data-backdrop]')[1]?.click();
    assert.equal(bgPicker.dispatched[0]?.type, 'sbc-backdrop-select');

    assert.ok(Object.keys(COMPONENT_REGISTRY).length >= 61);
  });

  it('supports collapsible mobile drawer open/close and auto-close on navigation in SbcSideNav', () => {
    const { el, root, dispatched } = mountComponent(SbcSideNav);
    el.collapsible = true;
    assert.equal(el.collapsible, true);
    assert.equal(el.menuOpen, false);

    root.querySelector('[data-nav-toggle]')?.click();
    assert.equal(el.menuOpen, true);
    assert.equal(dispatched.at(-1)?.type, 'sbc-nav-toggle');
    assert.deepEqual(dispatched.at(-1)?.detail, { open: true });

    root.querySelector('button[data-path="/source"]')?.click();
    assert.equal(el.menuOpen, false);
    assert.equal(dispatched.at(-1)?.type, 'sbc-navigate');
    assert.deepEqual(dispatched.at(-1)?.detail, { path: '/source' });

    el.openMenu();
    assert.equal(el.menuOpen, true);
    root.querySelector('[data-nav-close]')?.click();
    assert.equal(el.menuOpen, false);
  });
});
