import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BaseElement } from '@openwebclient/ui-kit/dom-utils';
import { COMPONENT_REGISTRY } from '@openwebclient/all/registry';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';

describe('Universal Custom Element Lifecycle Cleanup (All 60 sbc-* Components)', () => {
  it('should inherit BaseElement disconnectedCallback on every registered Web Component', () => {
    const entries = Array.isArray(COMPONENT_REGISTRY)
      ? COMPONENT_REGISTRY
      : Object.entries(COMPONENT_REGISTRY);
    assert.ok(entries.length >= 60);
    for (const [tag, Ctor] of entries) {
      assert.equal(
        typeof Ctor.prototype.disconnectedCallback,
        'function',
        `Expected ${tag} to inherit or implement disconnectedCallback()`,
      );
    }
  });

  it('should abort signals, run registered cleanups LIFO, and pause/reset shadow media on BaseElement disconnect', () => {
    const order: string[] = [];
    let paused = false;
    let loaded = false;
    let removedAttr: string | null = null;

    class TestCleanupElement extends BaseElement {
      setup(): void {
        const sig = this.getCleanupSignal();
        sig?.addEventListener('abort', () => order.push('abort'));
        this.registerCleanup(() => order.push('first'));
        this.registerCleanup(() => order.push('second'));
      }
    }

    const fakeVideo = {
      src: 'https://cdn.example.com/stream.mpd',
      pause(): void {
        paused = true;
      },
      removeAttribute(attr: string): void {
        removedAttr = attr;
      },
      load(): void {
        loaded = true;
      },
    };

    const el = new TestCleanupElement();
    Object.defineProperty(el, 'shadowRoot', {
      configurable: true,
      value: {
        innerHTML: '<video></video>',
        querySelectorAll: () => [fakeVideo],
      },
    });

    el.setup();
    el.disconnectedCallback();

    assert.deepEqual(order, ['abort', 'second', 'first']);
    assert.equal(paused, true);
    assert.equal(removedAttr, 'src');
    assert.equal(fakeVideo.src, '');
    assert.equal(loaded, true);
    assert.equal(el.shadowRoot?.innerHTML, '');
  });

  it('should immediately pause, clear src, destroy driver, and reset mounted state on SbcVideoPlayer stop/disconnect', () => {
    let paused = false;
    let loaded = false;
    let driverDestroyed = false;
    let unbound = false;

    const player = new SbcVideoPlayer();
    const mockVideo = {
      src: 'https://cdn.example.com/movie.mpd',
      pause(): void {
        paused = true;
      },
      removeAttribute(): void {},
      load(): void {
        loaded = true;
      },
    };
    Reflect.set(player, '_els', { video: mockVideo });
    player._mounted = true;
    player._unbindVideo = () => {
      unbound = true;
    };
    Reflect.set(player, '_driver', {
      destroy(): void {
        driverDestroyed = true;
      },
    });

    player.disconnectedCallback();

    assert.equal(paused, true);
    assert.equal(loaded, true);
    assert.equal(mockVideo.src, '');
    assert.equal(driverDestroyed, true);
    assert.equal(unbound, true);
    assert.equal(player._driver, null);
    assert.equal(player._els, null);
    assert.equal(player._mounted, false);
  });
});
