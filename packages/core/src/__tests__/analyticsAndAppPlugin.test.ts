import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import {
  createAccessibilityAnnouncer,
  createTelemetryPipeline,
} from '@openwebclient/core/analytics';
import { createAppAnalyticsPlugin } from '@openwebclient/core/createAppAnalyticsPlugin';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createPluginRegistry } from '@openwebclient/core/pluginRegistry';

describe('createTelemetryPipeline & createAccessibilityAnnouncer', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let sinkEvents: unknown[];
  let sut: ReturnType<typeof createTelemetryPipeline>;

  beforeEach(() => {
    eventBus = createEventBus();
    sinkEvents = [];
    sut = createTelemetryPipeline({
      deviceContext: { targetId: 'tizen-tv', clientClass: 'smart-tv' },
      sessionId: 'sess-test',
      initialContext: { backendId: 'jellyfin' },
      sinks: [
        (ev) => sinkEvents.push(ev),
        () => {
          throw new Error('sink outage');
        },
      ],
      eventBus,
    });
  });

  it('enriches envelopes with sessionId + context, isolates failing sinks, and flushes', () => {
    sut.setContext({ activeProfileId: 'p-1' });
    const env = sut.track('catalog:search', { query: 'space' });

    assert.equal(env.sessionId, 'sess-test');
    assert.equal(env.targetId, 'tizen-tv');
    assert.equal(env.properties.backendId, 'jellyfin');
    assert.equal(env.properties.activeProfileId, 'p-1');
    assert.equal(env.properties.query, 'space');
    assert.equal(sinkEvents.length, 1);

    const flushed = sut.flush();
    assert.equal(flushed.length, 1);
    assert.equal(sut.getEvents().length, 0);
  });

  it('announces non-empty a11y messages via TTS adapter and eventBus', () => {
    const ttsCalls: Array<{ text: string; politeness: string }> = [];
    const busCalls: unknown[] = [];
    eventBus.on('a11y:announce', (ev) => busCalls.push(ev));
    const announcer = createAccessibilityAnnouncer({
      ttsAdapter: (text, politeness) => ttsCalls.push({ text, politeness }),
      eventBus,
    });

    announcer.announce('   ');
    announcer.announce('Playing Episode 1', { politeness: 'assertive' });

    assert.deepEqual(ttsCalls, [{ text: 'Playing Episode 1', politeness: 'assertive' }]);
    assert.deepEqual(busCalls, [{ text: 'Playing Episode 1', politeness: 'assertive' }]);
  });
});

describe('createAppAnalyticsPlugin', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let tracked: Array<{ name: string; payload: unknown }>;
  let registry: ReturnType<typeof createPluginRegistry>;

  beforeEach(() => {
    eventBus = createEventBus();
    tracked = [];
    registry = createPluginRegistry({ eventBus });
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it('throws TypeError when track callback is missing', () => {
    assert.throws(() => Reflect.apply(createAppAnalyticsPlugin, undefined, [{}]), TypeError);
  });

  it('tracks screen views, locale shifts, errors, flags, and input mode changes until destroyed', () => {
    registry.register(
      createAppAnalyticsPlugin({
        track: (name, payload) => tracked.push({ name, payload }),
      }),
    );

    eventBus.emit('router:change', { path: '/browse', matched: { view: 'browse' }, params: {} });
    eventBus.emit('i18n:change', { locale: 'ar-SA', dir: 'rtl' });
    eventBus.emit('error:reported', { code: 'ERR_NET', category: 'network', retryable: true });
    eventBus.emit('error:cleared', {});
    eventBus.emit('flags:updated', { flagName: 'skipIntro', value: false });
    eventBus.emit('input:mode-change', { mode: 'gamepad', previous: 'pointer' });

    assert.deepEqual(
      tracked.map((t) => t.name),
      [
        'navigation:screen_view',
        'settings:locale_change',
        'error:reported',
        'error:cleared',
        'flags:updated',
        'input:mode_change',
      ],
    );

    registry.destroyAll();
    eventBus.emit('router:change', { path: '/after', matched: { view: 'home' } });
    assert.equal(tracked.length, 6);
  });

  it('isolates track() exceptions with console.warn', () => {
    const warnSpy = mock.method(console, 'warn', () => {});
    registry.register(
      createAppAnalyticsPlugin({
        track: () => {
          throw new Error('analytics sink down');
        },
      }),
    );

    eventBus.emit('router:change', { path: '/search', matched: { view: 'search' } });
    assert.equal(warnSpy.mock.callCount(), 1);
  });
});
