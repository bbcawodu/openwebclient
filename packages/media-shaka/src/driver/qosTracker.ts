import type { EventBus } from '@openwebclient/core/types';
import type { QosMetrics } from '@openwebclient/media-core/types';

export function createQosTracker({ eventBus = null }: { eventBus?: EventBus | null } = {}) {
  let loadStartedAt = 0;
  let rebufferStartedAt = 0;

  const qos: QosMetrics = {
    startupTimeMs: null,
    rebufferCount: 0,
    rebufferDurationMs: 0,
    gapJumpCount: 0,
    activeEngine: 'native-html5',
  };

  return {
    markLoadStart(): void {
      loadStartedAt = Date.now();
      qos.startupTimeMs = null;
    },
    setActiveEngine(engine: string): void {
      qos.activeEngine = engine;
    },
    recordGapJump(from: number, to: number): void {
      qos.gapJumpCount += 1;
      if (eventBus) {
        const payload = { from, to, gapJumpCount: qos.gapJumpCount };
        eventBus.emit('player:gap-jumped', payload);
        eventBus.emit('playback:gap-jumped', payload);
      }
    },
    recordPlaying(): void {
      const now = Date.now();
      const wasRebuffering = rebufferStartedAt > 0;

      if (qos.startupTimeMs === null && loadStartedAt > 0) {
        qos.startupTimeMs = now - loadStartedAt;
      }
      if (wasRebuffering) {
        qos.rebufferDurationMs += now - rebufferStartedAt;
        rebufferStartedAt = 0;
      }

      if (eventBus) {
        const snap = { qos: { ...qos } };
        eventBus.emit('video:playing', snap);
        if (wasRebuffering) eventBus.emit('playback:recovered', snap);
      }
    },
    recordWaiting(): void {
      qos.rebufferCount += 1;
      rebufferStartedAt = Date.now();
      if (eventBus) {
        const snap = { qos: { ...qos } };
        eventBus.emit('video:waiting', snap);
        eventBus.emit('playback:stall', snap);
      }
    },
    snapshot: (): QosMetrics => ({ ...qos }),
  };
}
