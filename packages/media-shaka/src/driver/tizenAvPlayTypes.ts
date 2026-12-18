/** Event callback table registered with Samsung Tizen `webapis.avplay.setListener`. */
export interface TizenAvPlayListener {
  onbufferingstart?(): void;
  onbufferingprogress?(percent: number): void;
  onbufferingcomplete?(): void;
  oncurrentplaytime?(currentTimeMs: number): void;
  onstreamcompleted?(): void;
  onerror?(eventType: string): void;
}

/** Structural contract for the Samsung Tizen `webapis.avplay` native media API. */
export interface TizenAvPlayApiLike {
  open(url: string): void;
  setDisplayRect?(x: number, y: number, width: number, height: number): void;
  setDrm?(drmType: 'PLAYREADY' | 'WIDEVINE', operation: 'SetProperties', param: string): void;
  setListener(listener: TizenAvPlayListener): void;
  prepareAsync(onSuccess: () => void, onError: (err: unknown) => void): void;
  play(): void;
  pause(): void;
  seekTo(ms: number, onSuccess?: () => void, onError?: (err: unknown) => void): void;
  stop(): void;
  close(): void;
  suspend?(): void;
  restore?(url?: string, resumeTimeMs?: number, bPrepare?: boolean): void;
  getDuration?(): number;
}

/** Normalized playback driver wrapping Samsung Tizen AVPlay with seconds-based controls. */
export interface TizenAvPlayDriver {
  readonly available: boolean;
  load(streamUrl: string, drm?: { type: 'PLAYREADY' | 'WIDEVINE'; licenseServer: string; customData?: string }): Promise<void>;
  play(): void;
  pause(): void;
  seekToSec(sec: number): void;
  suspend(): void;
  restore(): void;
  stop(): void;
  destroy(): void;
  getCurrentTimeSec(): number;
}
