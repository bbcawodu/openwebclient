import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_LOCALES,
  ERROR_CATEGORIES,
  createAccessibilityAnnouncer,
  createComputed,
  createErrorManager,
  createEventBus,
  createFeatureFlags,
  createI18n,
  createReactiveStore,
  createSignal,
  createTelemetryPipeline,
  generateQrMatrix,
  renderQrSvg,
} from '../dist-lib/index.js';

describe('Core Primitives Integration Suite', () => {
  it('EventBus supports on, once, wildcard *, bounded history, and rejects invalid event names', () => {
  const bus = createEventBus({ maxHistory: 2 });
  const received: string[] = [];
  const offAll = bus.on('*', (ev) => {
    if (ev && typeof ev === 'object' && 'type' in ev && typeof ev.type === 'string') {
      received.push(ev.type);
    }
  });

  let onceHits = 0;
  bus.once('boot', () => {
    onceHits += 1;
  });

  bus.emit('boot', { step: 1 });
  bus.emit('boot', { step: 2 });
  bus.emit('ready', { ok: true });

  assert.equal(onceHits, 1);
  assert.deepEqual(received, ['boot', 'boot', 'ready']);
  assert.equal(bus.getHistory().length, 2);
  assert.equal(bus.getHistory()[1]?.type, 'ready');
  assert.throws(() => bus.emit(''));

  bus.clearHistory();
  assert.equal(bus.getHistory().length, 0);
  offAll();
});

  it('Signals, Computed, and ReactiveStore handle all client slices and memoized selectors', () => {
  const a = createSignal<unknown>(3);
  const b = createSignal<unknown>(4);
  let computeCount = 0;
  const sum = createComputed([a, b], (x, y) => {
    computeCount += 1;
    return Number(x) + Number(y);
  });
  assert.equal(sum.get(), 7);
  a.set(3); // No-op referential equality
  assert.equal(computeCount, 1);
  a.set((prev: unknown) => Number(prev) + 2);
  assert.equal(sum.get(), 9);
  sum.dispose();

  const bus = createEventBus();
  const store = createReactiveStore({ eventBus: bus });
  const readState = () => store.getState();
  let selectedCalls = 0;
  const unsub = store.select(
    (s) => s.settings.closedCaptions,
    () => {
      selectedCalls += 1;
    },
  );
  assert.equal(selectedCalls, 1);

  store.dispatch('WATCHLIST/TOGGLE', { id: 'i1', title: 'Movie 1' });
  assert.equal(readState().watchlist.length, 1);
  assert.equal(selectedCalls, 1); // Unrelated slice did not re-fire selector

  store.dispatch('SETTINGS/UPDATE', { closedCaptions: true });
  assert.equal(selectedCalls, 2);

  store.dispatch('HISTORY/RECORD', { id: 'i1', title: 'Movie 1' });
  assert.equal(readState().watchHistory.length, 1);
  store.dispatch('HISTORY/CLEAR');
  assert.equal(readState().watchHistory.length, 0);

  store.dispatch('PROFILE/SELECT', 'p-2');
  assert.equal(readState().profiles.activeProfileId, 'p-2');

  store.dispatch('NOTIFICATION/PUSH', { message: 'Saved' });
  const noteId = readState().notifications[0]?.id;
  assert.ok(noteId);
  store.dispatch('NOTIFICATION/DISMISS', noteId);
  assert.equal(readState().notifications.length, 0);

  store.dispatch('FLAGS/SET', { betaPlayer: true });
  assert.equal(readState().featureFlags.betaPlayer, true);

  assert.throws(() => Reflect.apply(store.dispatch, store, [{}]));
  unsub();
});

  it('I18n supports 7 built-in locales, RTL Arabic direction, pluralization, and fallback chains', () => {
  assert.ok(Object.keys(DEFAULT_LOCALES).length >= 7);
  const i18n = createI18n({ locale: 'en-US' });
  assert.equal(i18n.t('nav.home'), 'Home');
  assert.equal(i18n.tPlural('items.count', 1), '1 item');
  assert.equal(i18n.tPlural('items.count', 5), '5 items');
  assert.equal(i18n.getDirection(), 'ltr');

  i18n.setLocale('ja-JP');
  assert.equal(i18n.t('nav.home'), 'ホーム');

  const rtlRes = i18n.setLocale('ar-SA');
  assert.equal(rtlRes.dir, 'rtl');
  assert.equal(i18n.t('nav.home'), 'الرئيسية');
  assert.equal(i18n.t('nav.plans'), 'Plans'); // Falls back cleanly to en-US
});

  it('ErrorManager classifies all error categories and Telemetry isolates failing sinks', () => {
  const bus = createEventBus();
  const store = createReactiveStore({ eventBus: bus });
  const readState = () => store.getState();
  const errMgr = createErrorManager({ eventBus: bus, store });

  assert.equal(errMgr.classify({ message: 'HTTP 401 token expired' })?.category, ERROR_CATEGORIES.AUTH);
  assert.equal(errMgr.classify({ message: 'Widevine EME license error' })?.category, ERROR_CATEGORIES.DRM);
  assert.equal(errMgr.classify({ message: 'Concurrent stream limit reached' })?.category, ERROR_CATEGORIES.CONCURRENCY);
  assert.equal(errMgr.classify({ message: 'Network fetch timeout' })?.category, ERROR_CATEGORIES.NETWORK);
  assert.equal(errMgr.classify({ message: 'MSE decode buffer failure' })?.category, ERROR_CATEGORIES.PLAYBACK);

  const reported = errMgr.report({ code: 'NET_1', message: 'Offline' });
  assert.equal(reported?.retryable, true);
  assert.equal(readState().activeError?.code, 'NET_1');
  errMgr.clear();
  assert.equal(readState().activeError, null);

  const flags = createFeatureFlags({ defaults: { f1: false }, platformOverrides: { f1: true }, eventBus: bus });
  assert.equal(flags.isEnabled('f1'), true);
  flags.setOverride('f1', false);
  assert.equal(flags.isEnabled('f1'), false);

  const goodSinkEvents: unknown[] = [];
  const telemetry = createTelemetryPipeline({
    sinks: [
      () => {
        throw new Error('Broken sink must not crash client');
      },
      (ev) => goodSinkEvents.push(ev),
    ],
    eventBus: bus,
  });
  telemetry.track('app:test', { ok: true });
  assert.equal(goodSinkEvents.length, 1);

  const announced: string[] = [];
  const a11y = createAccessibilityAnnouncer({ ttsAdapter: (txt) => announced.push(txt), eventBus: bus });
  a11y.announce('Playback started');
  assert.deepEqual(announced, ['Playback started']);
});

  it('QR SVG generator produces deterministic 25x25 matrix with corner finder patterns and crisp SVG', () => {
  const m1 = generateQrMatrix('https://activate.example.com/?code=1234', 25);
  const m2 = generateQrMatrix('https://activate.example.com/?code=1234', 25);
  assert.equal(m1.length, 25);
  assert.deepEqual(m1, m2);
  // Top-left 7x7 finder border checks
  assert.equal(m1[0]?.[0], 1);
  assert.equal(m1[0]?.[6], 1);
  assert.equal(m1[3]?.[3], 1);
  assert.equal(m1[1]?.[1], 0);

  const svg = renderQrSvg('https://activate.example.com/?code=1234', { sizePx: 120 });
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /width="120" height="120"/);
  assert.match(svg, /<rect /);
});

});
