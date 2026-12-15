/** Structural subset of W3C `navigator.mediaCapabilities` for codec decoding probes. */
export interface MediaCapabilitiesLike {
  decodingInfo(config: {
    type: 'file' | 'media-source';
    video?: { contentType: string; width: number; height: number; bitrate: number; framerate: number };
    audio?: { contentType: string; channels?: string; bitrate?: number };
  }): Promise<{ supported: boolean; smooth?: boolean; powerEfficient?: boolean }>;
}

/** Synthesized Jellyfin `DeviceProfile` reflecting probed browser DirectPlay and codec support. */
export interface JellyfinProbedDeviceProfile {
  readonly Name: string;
  readonly MaxStreamingBitrate: number;
  readonly DirectPlayProfiles: ReadonlyArray<{
    Container: string;
    Type: 'Video' | 'Audio';
    VideoCodec?: string;
    AudioCodec?: string;
  }>;
  readonly TranscodingProfiles: ReadonlyArray<{
    Container: string;
    Type: 'Video' | 'Audio';
    VideoCodec?: string;
    AudioCodec: string;
    Protocol: 'hls' | 'http';
  }>;
  readonly SubtitleProfiles: ReadonlyArray<{ Format: string; Method: 'External' | 'Embed' | 'Encode' }>;
  readonly SupportedCodecs: {
    readonly video: ReadonlyArray<string>;
    readonly audio: ReadonlyArray<string>;
    readonly hdr10: boolean;
  };
}

const VIDEO_PROBES: ReadonlyArray<{ codec: string; mime: string }> = [
  { codec: 'h264', mime: 'video/mp4; codecs="avc1.640028"' },
  { codec: 'hevc', mime: 'video/mp4; codecs="hvc1.1.6.L120.90"' },
  { codec: 'vp9', mime: 'video/webm; codecs="vp09.00.41.08"' },
  { codec: 'av1', mime: 'video/mp4; codecs="av01.0.08M.08"' },
];

const AUDIO_PROBES: ReadonlyArray<{ codec: string; mime: string }> = [
  { codec: 'aac', mime: 'audio/mp4; codecs="mp4a.40.2"' },
  { codec: 'opus', mime: 'audio/webm; codecs="opus"' },
  { codec: 'flac', mime: 'audio/flac' },
  { codec: 'ac3', mime: 'audio/mp4; codecs="ac-3"' },
  { codec: 'eac3', mime: 'audio/mp4; codecs="ec-3"' },
];

/**
 * Dynamically probes browser/TV codecs using W3C `MediaCapabilities.decodingInfo()`
 * (with `canPlayType` fallback) to synthesize an accurate Jellyfin `DeviceProfile`.
 */
export async function probeBrowserDeviceProfile(options: {
  name?: string;
  maxStreamingBitrate?: number;
  mediaCapabilities?: MediaCapabilitiesLike | null;
  canPlayType?: ((mime: string) => string) | null;
  supportsLibassWasm?: boolean;
} = {}): Promise<JellyfinProbedDeviceProfile> {
  const {
    name = 'OpenClient Browser',
    maxStreamingBitrate = 40_000_000,
    mediaCapabilities = null,
    canPlayType = null,
    supportsLibassWasm = true,
  } = options;

  async function probeMime(kind: 'video' | 'audio', mime: string): Promise<boolean> {
    if (mediaCapabilities) {
      try {
        const res = await mediaCapabilities.decodingInfo(
          kind === 'video'
            ? { type: 'media-source', video: { contentType: mime, width: 1920, height: 1080, bitrate: 8_000_000, framerate: 30 } }
            : { type: 'media-source', audio: { contentType: mime, channels: '2', bitrate: 192_000 } },
        );
        return Boolean(res.supported);
      } catch {
        return false;
      }
    }
    if (canPlayType) {
      const support = canPlayType(mime);
      return support === 'probably' || support === 'maybe';
    }
    return mime.includes('avc1') || mime.includes('mp4a');
  }

  const video: string[] = [];
  for (const p of VIDEO_PROBES) {
    if (await probeMime('video', p.mime)) video.push(p.codec);
  }
  if (video.length === 0) video.push('h264');

  const audio: string[] = [];
  for (const p of AUDIO_PROBES) {
    if (await probeMime('audio', p.mime)) audio.push(p.codec);
  }
  if (audio.length === 0) audio.push('aac');

  const hdr10 = await probeMime('video', 'video/mp4; codecs="hev1.2.4.L153.B0"');
  const videoCsv = video.join(',');
  const audioCsv = audio.join(',');

  const profile: JellyfinProbedDeviceProfile = {
    Name: name,
    MaxStreamingBitrate: maxStreamingBitrate,
    DirectPlayProfiles: [
      { Container: 'mp4,m4v,mov', Type: 'Video', VideoCodec: videoCsv, AudioCodec: audioCsv },
      ...(video.includes('vp9') || video.includes('av1')
        ? [{ Container: 'webm', Type: 'Video' as const, VideoCodec: videoCsv, AudioCodec: audioCsv }]
        : []),
      { Container: 'mp3,aac,m4a,flac,ogg,webm', Type: 'Audio', AudioCodec: audioCsv },
    ],
    TranscodingProfiles: [
      { Container: 'mp4', Type: 'Video', VideoCodec: video.includes('hevc') ? 'hevc,h264' : 'h264', AudioCodec: 'aac', Protocol: 'hls' },
      { Container: 'mp3', Type: 'Audio', AudioCodec: 'mp3', Protocol: 'http' },
    ],
    SubtitleProfiles: [
      { Format: 'vtt', Method: 'External' },
      { Format: 'srt', Method: 'External' },
      { Format: 'ass', Method: supportsLibassWasm ? 'External' : 'Encode' },
      { Format: 'ssa', Method: supportsLibassWasm ? 'External' : 'Encode' },
      { Format: 'pgssub', Method: 'Encode' },
    ],
    SupportedCodecs: { video, audio, hdr10 },
  };
  return Object.freeze(profile);
}
