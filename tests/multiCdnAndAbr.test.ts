import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core';
import {
  createCustomAbrController,
  createMultiCdnSteeringEngine,
  parseCmsdHeaders,
  parseContentSteeringManifest,
} from '@openwebclient/media-shaka';

describe('Multi-CDN Traffic Steering & Scale-Hardened Custom ABR (#26)', () => {
  describe('HLS/DASH Content Steering & CTA-5006 CMSD Parsers', () => {
    it('should parse HLS #EXT-X-CONTENT-STEERING, DASH <ContentSteering>, and CMSD headers accurately', () => {
      const hls = parseContentSteeringManifest(
        '#EXTM3U\n#EXT-X-CONTENT-STEERING:SERVER-URI="https://steer.example.com/v1",PATHWAY-ID="CDN-A"\n',
      );
      assert.equal(hls?.serverUri, 'https://steer.example.com/v1');
      assert.equal(hls?.defaultPathwayId, 'CDN-A');

      const dash = parseContentSteeringManifest(
        '<MPD><ContentSteering defaultServiceLocation="CDN-B" queryBeforeStart="true">https://steer.example.com/dash</ContentSteering></MPD>',
      );
      assert.equal(dash?.serverUri, 'https://steer.example.com/dash');
      assert.equal(dash?.defaultPathwayId, 'CDN-B');
      assert.equal(dash?.queryBeforeStart, true);

      const cmsd = parseCmsdHeaders({
        cmsdStatic: 'br=4500,d=4000',
        cmsdDynamic: '"cdn-a";etp=12000;mb=8000;rd=18;rtt=24',
      });
      assert.equal(cmsd.encodedBitrateKbps, 4500);
      assert.equal(cmsd.estimatedThroughputKbps, 12000);
      assert.equal(cmsd.maxSuggestedBitrateKbps, 8000);
      assert.equal(cmsd.responseDelayMs, 18);
      assert.equal(cmsd.rttMs, 24);
    });
  });

  describe('createMultiCdnSteeringEngine', () => {
    it('should fail over within 2 degraded 503 segments, prevent flapping during cooldown, and obey steering manifests', async () => {
      let nowMs = 100_000;
      const bus = createEventBus();
      const switches: Array<{ from: string; to: string; reason: string }> = [];
      bus.on('cdn:pathway-switched', (p) => switches.push(p as { from: string; to: string; reason: string }));

      const steering = createMultiCdnSteeringEngine({
        pathways: [
          { id: 'CDN-A', baseUrl: 'https://cdn-a.example.com/' },
          { id: 'CDN-B', baseUrl: 'https://cdn-b.example.com/' },
        ],
        cooldownMs: 15_000,
        consecutiveErrorFailover: 2,
        eventBus: bus,
        now: () => nowMs,
        fetchImpl: async () => ({
          ok: true,
          status: 200,
          json: async () => ({
            VERSION: 1,
            TTL: 300,
            'PATHWAY-PRIORITY': ['CDN-A', 'CDN-B'],
          }),
        }),
      });

      assert.equal(steering.getActivePathway().id, 'CDN-A');
      assert.equal(steering.resolveSegmentUrl('/seg-1.m4s'), 'https://cdn-a.example.com/seg-1.m4s');

      // 2 consecutive 503 errors trigger immediate failover to CDN-B
      steering.recordSegmentSample({ pathwayId: 'CDN-A', ok: false, status: 503, ttfbMs: 900 });
      const failRes = steering.recordSegmentSample({ pathwayId: 'CDN-A', ok: false, status: 503, ttfbMs: 1100 });
      assert.equal(failRes.switched, true);
      assert.equal(failRes.activePathwayId, 'CDN-B');

      // Within cooldown window, healthy optimization does NOT flap back to CDN-A
      nowMs += 2000;
      const noFlap = steering.recordSegmentSample({
        pathwayId: 'CDN-B',
        ok: true,
        status: 200,
        ttfbMs: 80,
        cmsdDynamicHeader: '"cdn-b";etp=14000;rd=15',
      });
      assert.equal(noFlap.switched, false);
      assert.equal(steering.getActivePathway().id, 'CDN-B');

      // Edge steering manifest explicitly reprioritizes pathways
      const refreshed = await steering.refreshSteeringManifest('https://steer.example.com/v1');
      assert.equal(refreshed, true);
      assert.equal(steering.getActivePathway().id, 'CDN-A');
      assert.equal(switches.length, 2);
      assert.equal(steering.getHealthSnapshot().length, 2);
    });
  });

  describe('createCustomAbrController (Dual-EWMA + BOLA + Smart TV & HDCP Caps)', () => {
    it('should step down on bandwidth drop without oscillating, apply stall damping, and enforce Smart TV + HDCP caps', () => {
      let nowMs = 50_000;
      const bus = createEventBus();
      const events: string[] = [];
      bus.on('abr:stall-throttled', () => events.push('stall'));

      const abr = createCustomAbrController({
        defaultBandwidthBps: 12_000_000,
        maxBitrateKbps: 10_000,
        hdcpVersion: 'hdcp-1.4', // caps at 1080p / 8000 Kbps
        switchIntervalMs: 5_000,
        eventBus: bus,
        now: () => nowMs,
      });

      abr.setVariants([
        { id: '360p', bandwidthBps: 900_000, height: 360 },
        { id: '720p', bandwidthBps: 3_000_000, height: 720 },
        { id: '1080p', bandwidthBps: 6_500_000, height: 1080 },
        { id: '4k', bandwidthBps: 18_000_000, height: 2160 },
      ]);

      // HDCP 1.4 strictly blocks 4K even with high bandwidth + healthy buffer
      const initial = abr.chooseVariant(18);
      assert.equal(initial?.id, '1080p');

      // Sudden bandwidth drop + low buffer forces immediate step-down (never blocked by switchIntervalMs)
      for (let i = 0; i < 6; i += 1) {
        abr.segmentDownloaded(1000, 150_000); // ~1.2 Mbps
      }
      const steppedDown = abr.chooseVariant(2.5);
      assert.equal(steppedDown?.id, '360p');

      // Rebuffer stall applies damping factor & emits closed-loop telemetry
      abr.recordRebufferStall();
      assert.ok(abr.getTelemetry().stallPenaltyFactor < 1);
      assert.ok(events.includes('stall'));

      // Brief bandwidth spike inside switchIntervalMs does NOT oscillate upward immediately
      nowMs += 1000;
      for (let i = 0; i < 5; i += 1) abr.segmentDownloaded(100, 200_000);
      assert.equal(abr.chooseVariant(18)?.id, '360p');

      // Once switch cooldown elapses, safely steps up within HDCP 1.4 cap
      nowMs += 6000;
      const recovered = abr.chooseVariant(18);
      assert.ok(recovered && recovered.height <= 1080 && recovered.bandwidthBps > 900_000);
    });
  });
});
