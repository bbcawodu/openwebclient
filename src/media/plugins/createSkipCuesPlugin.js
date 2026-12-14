/**
 * Self-registering skip-cues plugin enforcing Tri-State Async Modeling (RFC-001 §8.1):
 * - `undefined`: not yet loaded
 * - `[]`: disabled or loaded with zero valid skip cues
 * - `null`: upstream fetch failed
 */
export function createSkipCuesPlugin(config) {
  if (!config || typeof config.fetchSkipCues !== 'function') {
    throw new TypeError(
      'createSkipCuesPlugin: config must contain fetchSkipCues function',
    );
  }

  let skipCues = undefined;
  let unsubscribers = [];

  async function loadSkipCues(content, isEnabled = true) {
    if (isEnabled === false) {
      skipCues = [];
      return skipCues;
    }
    if (!content?.id) {
      return skipCues;
    }

    try {
      const response = await config.fetchSkipCues(content.id);
      const duration = Number.isFinite(content.durationSec)
        ? content.durationSec
        : Infinity;
      skipCues = Array.isArray(response)
        ? response.filter(
            (cue) =>
              Number.isFinite(cue?.startSec) &&
              Number.isFinite(cue?.endSec) &&
              cue.endSec < duration,
          )
        : [];
      return skipCues;
    } catch {
      skipCues = null;
      return skipCues;
    }
  }

  return Object.freeze({
    name: 'skip-cues',
    loadSkipCues,
    getSkipCues: () => skipCues,

    install({ eventBus } = {}) {
      if (!eventBus) return;
      unsubscribers.push(
        eventBus.on('playback:loaded', function onPlaybackLoadedForSkipCues(ev) {
          loadSkipCues(ev?.content ?? ev, ev?.skipCuesEnabled !== false);
        }),
      );
    },

    destroy() {
      for (const unsub of unsubscribers) {
        if (typeof unsub === 'function') unsub();
      }
      unsubscribers = [];
    },
  });
}
