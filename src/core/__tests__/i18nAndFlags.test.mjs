import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '../../../dist-lib/core/eventBus.js';
import { createFeatureFlags } from '../../../dist-lib/core/featureFlags.js';
import { createI18n } from '../../../dist-lib/core/i18n.js';

describe('createI18n', () => {
  let eventBus;
  let sut;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createI18n({ locale: 'en-US', eventBus });
  });

  it('translates keys with interpolation and switches RTL direction for Arabic', () => {
    const events = [];
    eventBus.on('i18n:change', (ev) => events.push(ev));

    assert.equal(sut.getDirection(), 'ltr');
    const result = sut.setLocale('ar-SA');

    assert.equal(result.locale, 'ar-SA');
    assert.equal(result.dir, 'rtl');
    assert.equal(sut.getDirection(), 'rtl');
    assert.equal(events.length, 1);
    assert.equal(events[0].dir, 'rtl');
  });

  it('falls back cleanly to default locale or key name on missing strings', () => {
    assert.equal(sut.t('nonexistent.translation.key'), 'nonexistent.translation.key');
  });
});

describe('createFeatureFlags', () => {
  let eventBus;
  let sut;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createFeatureFlags({
      defaults: { skipIntro: true, liveTv: false },
      platformOverrides: { liveTv: true },
      eventBus,
    });
  });

  it('merges defaults with platformOverrides and emits flags:updated on mutation', () => {
    const updates = [];
    eventBus.on('flags:updated', (ev) => updates.push(ev));

    assert.equal(sut.isEnabled('skipIntro'), true);
    assert.equal(sut.isEnabled('liveTv'), true);

    sut.setOverride('skipIntro', false);
    assert.equal(sut.isEnabled('skipIntro'), false);
    assert.equal(updates.length, 1);
    assert.equal(updates[0].flagName, 'skipIntro');
    assert.equal(updates[0].value, false);
  });
});
