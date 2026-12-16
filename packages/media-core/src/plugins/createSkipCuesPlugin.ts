import type { SkipSegment } from '@openwebclient/backend-contract/types';
import type {
  PluginDescriptor,
  PluginInstallContext,
  Unsubscribe,
} from '@openwebclient/core/types';

/** Configuration providing the backend fetcher for intro/outro skip segments. */
export interface SkipCuesPluginConfig {
  fetchSkipCues(contentId: string): Promise<SkipSegment[] | unknown>;
}

/** Minimal loaded media descriptor supplying item ID and total duration in seconds. */
export interface SkipCuesContentLike {
  id?: string;
  durationSec?: number;
}

/** Lifecycle plugin fetching and caching validated skip segments for active content. */
export interface SkipCuesPlugin extends PluginDescriptor {
  loadSkipCues(content: SkipCuesContentLike | null | undefined, isEnabled?: boolean): Promise<SkipSegment[] | null | undefined>;
  getSkipCues(): SkipSegment[] | null | undefined;
}

export function createSkipCuesPlugin(config: SkipCuesPluginConfig): SkipCuesPlugin {
  if (!config || typeof config.fetchSkipCues !== 'function') {
    throw new TypeError(
      'createSkipCuesPlugin: config must contain fetchSkipCues function',
    );
  }

  let skipCues: SkipSegment[] | null | undefined = undefined;
  let unsubscribers: Unsubscribe[] = [];

  async function loadSkipCues(
    content: SkipCuesContentLike | null | undefined,
    isEnabled = true,
  ): Promise<SkipSegment[] | null | undefined> {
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
        ? (content.durationSec as number)
        : Infinity;

      skipCues = Array.isArray(response)
        ? (response as SkipSegment[]).filter(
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

    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      const { eventBus } = context;
      if (!eventBus) return;
      unsubscribers.push(
        eventBus.on<{ content?: SkipCuesContentLike; skipCuesEnabled?: boolean } & SkipCuesContentLike>(
          'playback:loaded',
          function onPlaybackLoadedForSkipCues(ev) {
            void loadSkipCues(ev?.content ?? ev, ev?.skipCuesEnabled !== false);
          },
        ),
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
