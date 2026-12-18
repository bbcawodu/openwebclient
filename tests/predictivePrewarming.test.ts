import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core';
import { createPrefetchCoordinator } from '@openwebclient/media-core';
import { resolvePrefetchedShakaResponse, wrapShakaRequestWithPrefetchCache } from '@openwebclient/media-shaka';

describe('Predictive Network, Manifest & Next-Episode Pre-Warming (#25)', () => {
  it('should fire 0 fetches during rapid 20-card D-pad scrolling, 1 fetch after dwell, and abort on blur', async () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('prefetch:warmed', () => events.push('warmed'));
    bus.on('prefetch:aborted', () => events.push('aborted'));

    const appendedLinks: Array<{ rel: string; href: string }> = [];
    const fetchedUrls: string[] = [];
    let abortObserved = false;

    const coordinator = createPrefetchCoordinator({
      dwellMs: 25,
      lowMemoryMode: true,
      eventBus: bus,
      documentTarget: {
        head: { appendChild: (node) => { appendedLinks.push(node as { rel: string; href: string }); return node; } },
        createElement: () => ({ rel: '', href: '' }),
      },
      fetchImpl: async (url, init) => {
        fetchedUrls.push(url);
        if (url.includes('slow-abort')) {
          return await new Promise((_, reject) => {
            init?.signal?.addEventListener('abort', () => {
              abortObserved = true;
              reject(new Error('AbortError'));
            });
          });
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/vnd.apple.mpegurl' },
          arrayBuffer: async () => new TextEncoder().encode('#EXTM3U\n#EXT-X-VERSION:7').buffer,
        };
      },
    });

    // Rapid 20-card D-pad scroll -> 0 fetches triggered for cards 0..18
    for (let i = 0; i < 20; i += 1) {
      coordinator.scheduleFocusPrefetch({
        itemId: `card-${i}`,
        manifestUrl: `https://cdn.example.com/item-${i}/master.m3u8`,
        initSegmentUrl: `https://cdn.example.com/item-${i}/init.mp4`,
      });
    }
    assert.equal(fetchedUrls.length, 0);

    // Wait past 25ms dwell -> only card-19 manifest + init segment fetched + 1 preconnect hint
    await new Promise((r) => setTimeout(r, 50));
    assert.deepEqual(fetchedUrls, [
      'https://cdn.example.com/item-19/master.m3u8',
      'https://cdn.example.com/item-19/init.mp4',
    ]);
    assert.equal(appendedLinks.length, 1);
    assert.equal(appendedLinks[0]?.rel, 'preconnect');
    assert.equal(appendedLinks[0]?.href, 'https://cdn.example.com');

    // Verify blur aborts in-flight fetch cleanly
    coordinator.scheduleFocusPrefetch({ itemId: 'slow', manifestUrl: 'https://cdn.example.com/slow-abort.m3u8' });
    await new Promise((r) => setTimeout(r, 35));
    coordinator.cancelPendingFocus();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(abortObserved, true);
    assert.ok(events.includes('warmed'));
    assert.ok(events.includes('aborted'));

    coordinator.destroy();
  });

  it('should strictly enforce Smart TV maxBytes LRU cap across 100 focus cycles with zero unbounded growth', async () => {
    const chunk = new Uint8Array(1024).fill(7);
    const coordinator = createPrefetchCoordinator({
      dwellMs: 0,
      maxBytes: 4096, // 4 KB strict cap -> max 4 entries
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        arrayBuffer: async () => chunk.buffer.slice(0),
      }),
    });

    for (let i = 0; i < 100; i += 1) {
      await coordinator.prewarmNextEpisode({
        itemId: `ep-${i}`,
        manifestUrl: `https://cdn.example.com/ep-${i}.m3u8`,
      });
    }

    const stats = coordinator.getStats();
    assert.ok(stats.currentBytes <= 4096, `Expected bytes <= 4096, got ${stats.currentBytes}`);
    assert.equal(stats.entries, 4);
    assert.equal(stats.evictions, 96);
    coordinator.destroy();
  });

  it('should trigger T-30s next-episode pre-warm and serve 0ms Shaka cache hits cutting simulated TTFF >= 40%', async () => {
    const manifestUrl = 'https://cdn.example.com/ep-2/master.m3u8';
    const coordinator = createPrefetchCoordinator({
      fetchImpl: async () => {
        await new Promise((r) => setTimeout(r, 35)); // simulated 35ms network RTT
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/vnd.apple.mpegurl' },
          arrayBuffer: async () => new TextEncoder().encode('#EXTM3U').buffer,
        };
      },
    });

    assert.equal(coordinator.shouldTriggerNextEpisode(100, 1400, 30), false);
    assert.equal(coordinator.shouldTriggerNextEpisode(1375, 1400, 30), true);

    await coordinator.prewarmNextEpisode({ itemId: 'ep-2', manifestUrl });

    let fallbackCalls = 0;
    const loader = wrapShakaRequestWithPrefetchCache(coordinator, async (uri) => {
      fallbackCalls += 1;
      await new Promise((r) => setTimeout(r, 35));
      return { uri, fromCache: false };
    });

    const tWarmStart = performance.now();
    const warmRes = await loader(manifestUrl);
    const warmMs = performance.now() - tWarmStart;

    const tColdStart = performance.now();
    await loader('https://cdn.example.com/ep-3/master.m3u8');
    const coldMs = performance.now() - tColdStart;

    assert.equal('fromCache' in warmRes && warmRes.fromCache, true);
    assert.equal(fallbackCalls, 1);
    assert.ok(warmMs < coldMs * 0.5, `Expected warm (${warmMs.toFixed(2)}ms) << cold (${coldMs.toFixed(2)}ms)`);
    assert.equal(resolvePrefetchedShakaResponse(coordinator, 'https://cdn.example.com/missing.m3u8'), null);
    coordinator.destroy();
  });
});
