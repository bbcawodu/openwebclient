import type { EventBus } from '@openwebclient/core/types';

/** Minimal Web Speech API surface injected for browser TTS playback or unit tests. */
export interface SpeechSynthesisLike {
  speak(utterance: { text: string; lang?: string; rate?: number }): void;
  cancel(): void;
}

/** Unified text-to-speech controller routing announcements to OEM, browser, or noop backends. */
export interface TtsEngine {
  readonly backend: 'oem-bridge' | 'speech-synthesis' | 'noop';
  speak(text: string, options?: { interrupt?: boolean; locale?: string; rate?: number }): boolean;
  stop(): void;
  setEnabled(enabled: boolean): void;
  isEnabled(): boolean;
  getHistory(): ReadonlyArray<string>;
}

/**
 * Live browser (`window.speechSynthesis`) and OEM screen-reader TTS engine
 * (Tizen / webOS / Firebolt) with queue interruption and EventBus diagnostics.
 */
export function createTtsEngine(options: {
  enabled?: boolean;
  locale?: string;
  rate?: number;
  oemSpeak?: ((text: string, opts: { locale: string; rate: number }) => void) | null;
  oemCancel?: (() => void) | null;
  speechSynthesis?: SpeechSynthesisLike | null;
  eventBus?: EventBus | null;
} = {}): TtsEngine {
  const {
    locale: defaultLocale = 'en-US',
    rate: defaultRate = 1.0,
    oemSpeak = null,
    oemCancel = null,
    eventBus = null,
  } = options;
  const synth =
    options.speechSynthesis ??
    (typeof window !== 'undefined' && 'speechSynthesis' in window
      ? (window.speechSynthesis as unknown as SpeechSynthesisLike)
      : null);

  let enabled = options.enabled !== false;
  const history: string[] = [];
  const backend: TtsEngine['backend'] = oemSpeak
    ? 'oem-bridge'
    : synth
      ? 'speech-synthesis'
      : 'noop';

  function stop(): void {
    if (oemCancel) oemCancel();
    else synth?.cancel();
  }

  function speak(
    text: string,
    opts: { interrupt?: boolean; locale?: string; rate?: number } = {},
  ): boolean {
    const clean = String(text || '').trim();
    if (!enabled || !clean) return false;
    if (opts.interrupt !== false) stop();

    const locale = opts.locale || defaultLocale;
    const rate = opts.rate ?? defaultRate;
    history.push(clean);
    if (history.length > 50) history.shift();

    if (oemSpeak) {
      oemSpeak(clean, { locale, rate });
    } else if (synth) {
      const utterance =
        typeof SpeechSynthesisUtterance !== 'undefined'
          ? Object.assign(new SpeechSynthesisUtterance(clean), { lang: locale, rate })
          : { text: clean, lang: locale, rate };
      synth.speak(utterance);
    }
    eventBus?.emit('tts:speak', { text: clean, locale, backend });
    return backend !== 'noop';
  }

  return Object.freeze({
    backend,
    speak,
    stop,
    setEnabled(next: boolean) {
      enabled = Boolean(next);
      if (!enabled) stop();
    },
    isEnabled: () => enabled,
    getHistory: () => history.slice(),
  });
}
