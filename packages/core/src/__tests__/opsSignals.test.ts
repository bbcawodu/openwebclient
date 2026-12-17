import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createConsentManager } from '@openwebclient/core/consent';
import { createOpsSignalsClient } from '@openwebclient/core/telemetry';

describe('createOpsSignalsClient (Option B Ad-Blocker-Proof Telemetry SDK)', () => {
  it('should enforce ring-buffer ceiling offline, auto-flush batches over neutral endpoint, and prefer sendBeacon on unload', async () => {
    const offline = createOpsSignalsClient({
      maxQueueSize: 5,
      attachBrowserListeners: false,
    });
    for (let i = 0; i < 8; i += 1) offline.recordRouteView(`/offline-${i}`);
    assert.equal(offline.getSnapshot().queuedCount, 5);
    assert.equal(offline.getSnapshot().droppedCount, 3);
    offline.destroy();

    interface OpsSignalEnvelope {
      events: Array<{ kind: string; attrs: Record<string, unknown> }>;
    }
    const fetchCalls: Array<{ url: string; body: OpsSignalEnvelope }> = [];
    const beaconCalls: Array<{ url: string; body: OpsSignalEnvelope }> = [];

    const client = createOpsSignalsClient({
      endpointUrl: 'https://api.example.com/v1/ops/signals',
      app: 'media-app',
      targetId: 'tizen-tv',
      sessionId: 'sess-fixed',
      maxQueueSize: 10,
      batchSize: 6,
      flushIntervalMs: 0,
      attachBrowserListeners: false,
      fetchImpl: async (url, init) => {
        fetchCalls.push({ url, body: JSON.parse(String(init.body)) as OpsSignalEnvelope });
        return { ok: true };
      },
      sendBeaconImpl: (url, data) => {
        beaconCalls.push({ url, body: JSON.parse(data) as OpsSignalEnvelope });
        return true;
      },
    });

    for (let i = 0; i < 8; i += 1) {
      client.recordRouteView(`/page-${i}`);
    }
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(fetchCalls.length, 1);
    assert.equal(fetchCalls[0]?.url, 'https://api.example.com/v1/ops/signals');
    assert.equal(fetchCalls[0]?.body.events.length, 6);
    assert.equal(client.getSnapshot().queuedCount, 2);

    const remaining = await client.flush(false);
    assert.equal(remaining, 2);
    assert.equal(client.getSnapshot().sentCount, 8);

    client.recordWebVital('LCP', 980, '/');
    client.recordPlaybackQoe('startup_ms', 310, { codec: 'avc1' });
    client.recordMemorySnapshot({ mountedComponents: 12, reclaimedRegions: 4, jsHeapUsedMb: 38.2 });

    const beaconSent = await client.flush(true);
    assert.equal(beaconSent, 3);
    assert.equal(beaconCalls.length, 1);
    assert.equal(beaconCalls[0]?.body.events[2]?.kind, 'memory_snapshot');
    assert.equal(beaconCalls[0]?.body.events[2]?.attrs.reclaimedRegions, 4);

    client.destroy();
  });

  it('should respect consent gating for analytics while preserving crash diagnostics and deterministic sampling', () => {
    const consent = createConsentManager();
    consent.setCategoryConsent('analytics', false);

    const client = createOpsSignalsClient({
      consentManager: consent,
      attachBrowserListeners: false,
    });

    client.recordRouteView('/home');
    client.recordError(new Error('Playback stalled'), '/player');

    const snap = client.getSnapshot();
    assert.equal(snap.queuedCount, 1);
    assert.equal(snap.recentEvents[0]?.kind, 'runtime_error');

    const unsampled = createOpsSignalsClient({ sampleRate: 0, attachBrowserListeners: false });
    unsampled.recordRouteView('/ignored');
    assert.equal(unsampled.getSnapshot().sampledIn, false);
    assert.equal(unsampled.getSnapshot().queuedCount, 0);
  });
});
