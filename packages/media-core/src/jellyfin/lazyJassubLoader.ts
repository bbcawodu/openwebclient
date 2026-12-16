import {
  createAssSubtitleRenderer,
  type LibassRendererInstance,
  type LibassSubtitleBridge,
} from './assRendererBridge.ts';

/** Constructor signature for dynamically imported `jassub` / WASM `libass` renderers. */
export interface JassubConstructorLike {
  new (options: {
    video: HTMLVideoElement;
    subContent: string;
    workerUrl?: string;
    wasmUrl?: string;
    fonts?: ReadonlyArray<string>;
  }): {
    setTrack(assContent: string): void;
    resize?(): void;
    destroy(): void;
  };
}

/** Configuration for lazy on-demand loading of a WASM `jassub` subtitle worker. */
export interface LazyJassubOptions {
  video?: HTMLVideoElement | null;
  workerUrl?: string;
  wasmUrl?: string;
  fonts?: ReadonlyArray<string>;
  loadConstructor?: () => Promise<JassubConstructorLike | null>;
}

/**
 * Sample ASS/SSA anime typesetting script demonstrating styled dialogue,
 * positioning (`\an8`), and karaoke timing tags for WASM `libass` demos.
 */
export const SAMPLE_ASS_SUBTITLE_TRACK = [
  '[Script Info]',
  'ScriptType: v4.00+',
  'PlayResX: 1920',
  'PlayResY: 1080',
  '[V4+ Styles]',
  'Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, Bold, Alignment',
  'Style: Default,DejaVu Sans,58,&H00FFFFFF,&H00000000,0,2',
  'Style: Sign,DejaVu Sans,48,&H0038BDF8,&H000F172A,1,8',
  '[Events]',
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  'Dialogue: 0,0:00:01.00,0:00:05.00,Sign,,0,0,0,,{\\an8}ORBITAL STATION — SECTOR 7',
  'Dialogue: 0,0:00:05.50,0:00:10.00,Default,,0,0,0,,All telemetry links are nominal.',
].join('\n');

/** Public DASH/HLS reference stream descriptor bundled with a sample ASS track. */
export interface PublicDemoStream {
  readonly id: string;
  readonly title: string;
  readonly format: 'dash' | 'hls';
  readonly manifestUrl: string;
  readonly sampleAssTrack: string;
}

/** Public Creative Commons / Google Shaka reference streams for live playback demos. */
export const PUBLIC_SHAKA_DEMO_STREAMS: ReadonlyArray<PublicDemoStream> = Object.freeze([
  Object.freeze({
    id: 'angel-one-dash',
    title: 'Angel One (Multi-Audio / Multi-Sub DASH)',
    format: 'dash',
    manifestUrl: 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd',
    sampleAssTrack: SAMPLE_ASS_SUBTITLE_TRACK,
  }),
  Object.freeze({
    id: 'angel-one-hls',
    title: 'Angel One (HLS)',
    format: 'hls',
    manifestUrl: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
    sampleAssTrack: SAMPLE_ASS_SUBTITLE_TRACK,
  }),
]);

/**
 * Lazily resolves an optional `jassub` / `libass` WebAssembly renderer on demand
 * (zero upfront bundle cost) and adapts it to `LibassSubtitleBridge`, falling back
 * cleanly to DOM subtitle cues when WASM or the optional package is unavailable.
 */
export async function createLazyJassubBridge(
  options: LazyJassubOptions = {},
): Promise<LibassSubtitleBridge> {
  const { video = null, workerUrl, wasmUrl, fonts, loadConstructor } = options;
  if (!video || !loadConstructor) {
    return createAssSubtitleRenderer({ factory: null });
  }

  let Ctor: JassubConstructorLike | null = null;
  try {
    Ctor = await loadConstructor();
  } catch {
    Ctor = null;
  }

  if (!Ctor) {
    return createAssSubtitleRenderer({ factory: null });
  }

  const ResolvedCtor = Ctor;
  return createAssSubtitleRenderer({
    factory: (assContent: string): LibassRendererInstance => {
      const instance = new ResolvedCtor({
        video,
        subContent: assContent,
        workerUrl,
        wasmUrl,
        fonts,
      });
      return {
        setTrack: (next: string) => instance.setTrack(next),
        resize: () => instance.resize?.(),
        dispose: () => instance.destroy(),
      };
    },
  });
}
