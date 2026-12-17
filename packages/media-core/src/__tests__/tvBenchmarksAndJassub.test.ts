import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runTvBudgetBenchmark } from '../../../../scripts/benchmark-tv-budgets.ts';
import { createBifThumbPreview } from '@openwebclient/ui-player/bifThumbPreview';
import {
  PUBLIC_SHAKA_DEMO_STREAMS,
  SAMPLE_ASS_SUBTITLE_TRACK,
  SbcVideoPlayer,
  buildBifBuffer,
  createLazyJassubBridge,
  parseBif,
} from '../../../../dist-lib/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';
import { computeVirtualWindow } from '@openwebclient/ui-catalog/recycler/computeVirtualWindow';

describe('Smart TV Performance Budgets, Zero-Leak Teardown & Lazy JASSUB / Shaka Demo', () => {
  it('stays strictly under Smart TV gzipped bundle-size budgets across all 60 Web Components', async () => {
    const report = await runTvBudgetBenchmark();
    assert.equal(report.ok, true, `Smart TV bundle budget exceeded: ${report.violations.join('; ')}`);
    assert.ok(report.fullLibrary.files > 100);
    assert.ok(report.corePlusPlatformGzipKb <= report.budgetsGzipKb.corePlusPlatform);
    assert.ok(report.fullLibrary.gzipKb <= report.budgetsGzipKb.fullLibrary60Components);
  });

  it('caps 10,000-item recycler window DOM count and guarantees zero leaked BIF ObjectURLs across 50 cycles', () => {
    for (let i = 0; i < 50; i += 1) {
      const win = computeVirtualWindow({
        totalItems: 10_000,
        itemSize: 212,
        viewportSize: 1600,
        scrollOffset: i * 199 * 212,
        overscan: 2,
      });
      assert.ok(win.visibleCount <= 14, `Window exceeded cap: ${win.visibleCount} (${win.startIndex}..${win.endIndex})`);
    }

    const bif = parseBif(buildBifBuffer([
      { timestampIndex: 0, data: new Uint8Array([0xff, 0xd8, 0x01, 0xff, 0xd9]) },
      { timestampIndex: 10, data: new Uint8Array([0xff, 0xd8, 0x02, 0xff, 0xd9]) },
    ]));
    const activeUrls = new Set();
    let seq = 0;
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = () => {
      const u = `blob:tv-bench-${seq += 1}`;
      activeUrls.add(u);
      return u;
    };
    URL.revokeObjectURL = (u) => {
      activeUrls.delete(u);
    };
    try {
      const preview = createBifThumbPreview();
      for (let i = 0; i < 50; i += 1) {
        preview.getFrameUrl(bif.getFrameAt((i % 2) * 10));
      }
      assert.equal(activeUrls.size, 1, 'Only 1 active ObjectURL may exist during scrubbing');
      preview.revoke();
      assert.equal(activeUrls.size, 0, 'All ObjectURLs must be revoked on teardown');
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
    }
  });

  it('lazy-loads JASSUB WASM renderer on demand, syncs with SbcVideoPlayer, and disposes cleanly on disconnect', async () => {
    assert.ok(PUBLIC_SHAKA_DEMO_STREAMS.length >= 2);
    assert.match(SAMPLE_ASS_SUBTITLE_TRACK, /\\an8/);

    const fallback = await createLazyJassubBridge();
    assert.equal(fallback.backend, 'dom-fallback');

    let tracksLoaded = 0;
    let disposed = 0;
    class FakeJassub {
      setTrack() { tracksLoaded += 1; }
      destroy() { disposed += 1; }
    }

    const bridge: Awaited<ReturnType<typeof createLazyJassubBridge>> = await Reflect.apply(
      createLazyJassubBridge,
      undefined,
      [
        {
          video: {},
          workerUrl: '/vendor/jassub-worker.js',
          wasmUrl: '/vendor/jassub-worker.wasm',
          loadConstructor: async () => FakeJassub,
        },
      ],
    );
    assert.equal(bridge.backend, 'wasm-libass');
    assert.equal(bridge.loadAssTrack(SAMPLE_ASS_SUBTITLE_TRACK), true);
    assert.equal(tracksLoaded, 1);

    const mounted = mountComponent(SbcVideoPlayer);
    mounted.el.assBridge = bridge;
    mounted.el.playerState = { positionSec: 6.5 };
    mounted.el.disconnectedCallback();
    assert.equal(disposed, 1, 'SbcVideoPlayer disconnectedCallback must destroy active JASSUB worker');
  });
});
