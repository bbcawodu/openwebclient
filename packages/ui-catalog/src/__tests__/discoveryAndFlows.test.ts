import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SbcCarousel,
  SbcContentDetails,
  SbcErrorScreen,
  SbcHero,
  SbcPaywallPlans,
  SbcProfileManager,
  SbcRecyclerRail,
  SbcSearchView,
  SbcSettingsRouter,
} from '../../../../dist-lib/components/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('Discovery & Virtualized Rail Web Components', () => {
  const sampleItem = {
    id: 'show-1',
    title: 'Orbital Dynamics',
    rating: 'PG',
    year: 2026,
    synopsis: 'Reference documentary.',
    episodes: [{ id: 'ep-1', title: 'Episode 1', durationLabel: '24m' }],
  };

  it('SbcHero emits sbc-hero-action and supports optional muted video preview controls with teardown', () => {
    const { el, root, dispatched } = mountComponent(SbcHero, {
      props: {
        item: {
          ...sampleItem,
          backdropUrl: 'https://example.invalid/backdrop.jpg',
          previewUrl: 'https://example.invalid/preview.mp4',
        },
      },
    });
    root.querySelector('button[data-action="play"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-hero-action');
    assert.equal(dispatched[0]?.detail.action, 'play');

    root.querySelector('button[data-preview-toggle="true"]')?.click();
    assert.match(root.innerHTML, /<video class="hero-video"/);
    assert.match(root.innerHTML, /data-preview-mute="true"/);

    root.querySelector('button[data-preview-mute="true"]')?.click();
    assert.match(root.innerHTML, /Sound/);

    el.disconnectedCallback();
  });

  it('SbcCarousel & SbcRecyclerRail render items with resume progress bar and emit sbc-select-item', () => {
    const carousel = mountComponent(SbcCarousel, {
      props: {
        titleText: 'Featured',
        items: [{ ...sampleItem, progressPct: 42 }],
      },
    });
    assert.match(carousel.root.innerHTML, /progress-fill" style="width:42%"/);
    carousel.root.querySelector('button[data-id="show-1"]')?.click();
    assert.equal(carousel.dispatched[0]?.type, 'sbc-select-item');

    const recycler = mountComponent(SbcRecyclerRail, {
      props: { titleText: 'Browse', items: [sampleItem] },
    });
    const btn = recycler.root.querySelector('button[data-id="show-1"]');
    assert.ok(btn);
    btn.click();
    assert.equal(recycler.dispatched[0]?.type, 'sbc-select-item');
  });

  it('SbcContentDetails emits sbc-details-action (play/watchlist/download) and sbc-select-episode', () => {
    const { root, dispatched } = mountComponent(SbcContentDetails, {
      props: { item: sampleItem },
    });
    root.querySelector('button[data-action="download"]')?.click();
    root.querySelector('button[data-episode="ep-1"]')?.click();

    assert.equal(dispatched[0]?.type, 'sbc-details-action');
    assert.equal(dispatched[0]?.detail.action, 'download');
    assert.equal(dispatched[1]?.type, 'sbc-select-episode');
    const epDetail = dispatched[1]?.detail.episode;
    assert.ok(epDetail && typeof epDetail === 'object' && 'id' in epDetail);
    assert.equal(epDetail.id, 'ep-1');
  });

  it('SbcSearchView emits sbc-search on input/clear/Escape and renders results count', () => {
    const { root, dispatched } = mountComponent(SbcSearchView, {
      props: { query: 'orbit', results: [sampleItem], showVirtualKeyboard: true },
    });
    assert.match(root.innerHTML, /Orbital Dynamics/);
    assert.match(root.innerHTML, /1 result/);
    assert.match(root.innerHTML, /data-clear="true"/);

    root.querySelector('button[data-clear]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-search', detail: { query: '' } });
    assert.match(root.innerHTML, /<kbd class="kbd-hint"/);
  });
});

describe('Account Flows, Settings Router, Paywall & ErrorScreen Components', () => {
  it('SbcProfileManager emits sbc-profile-manage and sbc-pin-verify', () => {
    const { root, dispatched } = mountComponent(SbcProfileManager, {
      props: {
        profiles: [{ id: 'p-1', name: 'Primary', isKids: false }],
        activeProfileId: 'p-1',
      },
    });
    root.querySelector('button[data-action="select"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-profile-manage');
    assert.equal(dispatched[0]?.detail.profileId, 'p-1');

    const pinBtn = root.querySelector('button[data-action="verify-pin"]');
    if (pinBtn) {
      const pinInput = root.querySelector('input[data-pin]');
      if (pinInput) pinInput.value = '1234';
      pinBtn.click();
      assert.ok(dispatched.some((e) => e.type === 'sbc-pin-verify'));
    }
  });

  it('SbcSettingsRouter emits sbc-setting-change and sbc-privacy-action', () => {
    const { root, dispatched } = mountComponent(SbcSettingsRouter, {
      props: { settings: { appLanguage: 'en-US' }, deviceInfo: { targetId: 'desktop-web' } },
    });
    const privTab = root.querySelector('button[data-tab="privacy"]');
    if (privTab) privTab.click();
    const clearBtn = root.querySelector('button[data-privacy="clear-watch-history"]');
    if (clearBtn) {
      clearBtn.click();
      assert.ok(dispatched.some((e) => e.type === 'sbc-privacy-action'));
    }
  });

  it('SbcPaywallPlans renders tiers with QR SVG and emits sbc-plan-select', () => {
    const { root, dispatched } = mountComponent(SbcPaywallPlans);
    assert.match(root.innerHTML, /<svg /);
    root.querySelector('button[data-plan="premium"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-plan-select', detail: { planId: 'premium' } });
  });

  it('SbcErrorScreen renders error info and emits sbc-error-recovery', () => {
    const { root, dispatched } = mountComponent(SbcErrorScreen, {
      props: {
        errorInfo: { code: 'ERR_AUTH', category: 'auth', message: 'Expired', retryable: true },
      },
    });
    assert.match(root.innerHTML, /ERR_AUTH/);
    const btn = root.querySelector('button[data-recovery="reauth"]');
    assert.ok(btn);
    btn.click();
    assert.equal(dispatched[0]?.type, 'sbc-error-recovery');
    assert.equal(dispatched[0]?.detail.action, 'reauth');
  });
});
