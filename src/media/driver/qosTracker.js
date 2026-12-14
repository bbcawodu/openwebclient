export function createQosTracker({ eventBus = null } = {}) {
  let loadStartedAt = 0;
  let rebufferStartedAt = 0;

  const qos = {
    startupTimeMs: null,
    rebufferCount: 0,
    rebufferDurationMs: 0,
    gapJumpCount: 0,
    activeEngine: 'native-html5',
  };

  return {
    markLoadStart() {
      loadStartedAt = Date.now();
      qos.startupTimeMs = null;
    },
    setActiveEngine(engine) {
      qos.activeEngine = engine;
    },
    recordGapJump(from, to) {
      qos.gapJumpCount += 1;
      if (eventBus) {
        eventBus.emit('player:gap-jumped', {
          from,
          to,
          gapJumpCount: qos.gapJumpCount,
        });
      }
    },
    recordPlaying() {
      const now = Date.now();
      if (qos.startupTimeMs === null && loadStartedAt > 0) {
        qos.startupTimeMs = now - loadStartedAt;
      }
      if (rebufferStartedAt > 0) {
        qos.rebufferDurationMs += now - rebufferStartedAt;
        rebufferStartedAt = 0;
      }
      if (eventBus) eventBus.emit('video:playing', { qos: { ...qos } });
    },
    recordWaiting() {
      qos.rebufferCount += 1;
      rebufferStartedAt = Date.now();
      if (eventBus) eventBus.emit('video:waiting', { qos: { ...qos } });
    },
    snapshot: () => ({ ...qos }),
  };
}
