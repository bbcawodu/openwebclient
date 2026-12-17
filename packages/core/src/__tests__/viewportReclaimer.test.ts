import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createTelemetryPipeline,
  createViewportReclaimer,
  getComponentMemoryStats,
  resetComponentMemoryStats,
  resetDefaultViewportReclaimer,
} from '../../../../dist-lib/index.js';
import { SbcCarousel } from '@openwebclient/ui-catalog/discovery/SbcCarousel';
import { SbcResponsiveImage } from '@openwebclient/ui-kit/primitives/SbcResponsiveImage';
import { SbcRecyclerRail } from '@openwebclient/ui-catalog/recycler/SbcRecyclerRail';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

function createFakeObserverFactory() {
  let cb: IntersectionObserverCallback | null = null;
  const observed = new Set<unknown>();
  const factory = (callback: IntersectionObserverCallback) => {
    cb = callback;
    return {
      observe(target: Element) { observed.add(target); },
      unobserve(target: Element) { observed.delete(target); },
      disconnect() { observed.clear(); },
    };
  };
  const trigger = (target: unknown, isIntersecting: boolean) => {
    if (cb) {
      Reflect.apply(cb, undefined, [[{ target, isIntersecting }]]);
    }
  };
  return { factory, observed, trigger };
}

describe('ViewportReclaimer & UI Memory Management', () => {
  it('should reclaim off-screen elements after delay, cancel on scroll reversal, and honor focus-pin invariant', async () => {
    const { factory, observed, trigger } = createFakeObserverFactory();
    const reclaimer = createViewportReclaimer({ reclaimDelayMs: 25, observerFactory: factory });
    const target = { id: 'rail-1' };
    let leaves = 0;
    let enters = 0;
    let pinned = true;

    const unsub: unknown = Reflect.apply(reclaimer.observe, reclaimer, [
      target,
      {
        isPinned: () => pinned,
        onLeave: () => { leaves += 1; },
        onEnter: () => { enters += 1; },
      },
    ]);
    assert.equal(observed.has(target), true);

    // Pinned element must NOT be reclaimed when scrolled out
    trigger(target, false);
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(leaves, 0);
    assert.equal(reclaimer.getStats().reclaimedCount, 0);

    // Fast reversal back into viewport cancels pending reclamation
    pinned = false;
    trigger(target, false);
    trigger(target, true);
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(leaves, 0);

    // Unpinned element staying off-screen gets reclaimed and later restored
    trigger(target, false);
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(leaves, 1);
    assert.equal(reclaimer.getStats().reclaimedCount, 1);
    assert.equal(reclaimer.getStats().totalReclamations, 1);

    trigger(target, true);
    assert.equal(enters, 2);
    assert.equal(reclaimer.getStats().reclaimedCount, 0);
    assert.equal(reclaimer.getStats().totalRestorations, 1);

    assert.equal(typeof unsub, 'function');
    if (typeof unsub === 'function') {
      Reflect.apply(unsub, undefined, []);
    }
    assert.equal(observed.has(target), false);
    reclaimer.destroy();
  });

  it('should track BaseElement mounted/unmounted residency and strip <img> src on disconnect', () => {
    resetComponentMemoryStats();
    resetDefaultViewportReclaimer();

    const { el, root } = mountComponent(SbcResponsiveImage, {
      props: { source: { src: 'https://cdn.example/poster.jpg', alt: 'Poster' } },
    });
    assert.ok(getComponentMemoryStats().mountedCount >= 1);
    assert.ok(root.innerHTML.includes('poster.jpg'));

    el.disconnectedCallback();
    assert.equal(getComponentMemoryStats().mountedCount, 0);
    assert.ok(getComponentMemoryStats().totalUnmounts >= 1);
    assert.equal(root.innerHTML, '');
  });

  it('should reclaim off-screen SbcCarousel and SbcRecyclerRail DOM nodes cleanly without losing data', () => {
    resetDefaultViewportReclaimer();
    const items = Array.from({ length: 12 }, (_, idx) => ({ id: `m-${idx}`, title: `Title ${idx}` }));

    const carousel = mountComponent(SbcCarousel, { props: { items } });
    assert.ok(carousel.root.innerHTML.includes('Title 0'));
    carousel.el.disconnectedCallback();
    assert.equal(carousel.root.innerHTML, '');

    const recycler = mountComponent(SbcRecyclerRail, { props: { items } });
    assert.ok(recycler.root.innerHTML.includes('Mounted'));
    recycler.el.disconnectedCallback();
    assert.equal(recycler.root.innerHTML, '');
  });

  it('should enforce bounded ring-buffer memory ceiling on createTelemetryPipeline', () => {
    const pipe = createTelemetryPipeline({ maxQueueSize: 5 });
    for (let i = 0; i < 12; i += 1) {
      pipe.track(`evt:${i}`);
    }
    assert.equal(pipe.getEvents().length, 5);
    assert.equal(pipe.getEvents()[0]?.eventName, 'evt:7');
    assert.equal(pipe.getDroppedCount?.(), 7);
  });
});
