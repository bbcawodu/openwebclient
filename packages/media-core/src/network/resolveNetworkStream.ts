import type {
  ParsedNetworkStream,
  ResolveNetworkStreamOptions,
  VlcNetworkProtocol,
} from './networkStreamTypes.ts';
import { parseYouTubeUrl } from './parseYouTubeUrl.ts';

/**
 * All network URL schemes accepted by VLC and normalized by the OpenClient player.
 */
export const SUPPORTED_VLC_PROTOCOLS: ReadonlySet<VlcNetworkProtocol> = new Set<VlcNetworkProtocol>([
  'http', 'https', 'blob', 'rtsp', 'rtsps', 'rtmp', 'rtmps', 'rtmpe', 'rtmpt',
  'srt', 'rtp', 'udp', 'mms', 'mmsh', 'mmst',
  'smb', 'ftp', 'ftps', 'sftp', 'nfs', 'icy', 'shout',
]);

const GATEWAY_ONLY_PROTOCOLS: ReadonlySet<VlcNetworkProtocol> = new Set<VlcNetworkProtocol>([
  'rtsp', 'rtsps', 'rtmp', 'rtmps', 'rtmpe', 'rtmpt',
  'srt', 'rtp', 'udp', 'mms', 'mmsh', 'mmst',
  'smb', 'ftp', 'ftps', 'sftp', 'nfs',
]);

const LIVE_HINT_PROTOCOLS: ReadonlySet<VlcNetworkProtocol> = new Set<VlcNetworkProtocol>([
  'rtsp', 'rtsps', 'rtmp', 'rtmps', 'rtmpe', 'rtmpt',
  'srt', 'rtp', 'udp', 'mms', 'mmsh', 'mmst', 'icy', 'shout',
]);

const UNSAFE_SCHEME_RE = /^(?:javascript|data|vbscript|file):/i;

function extractScheme(raw: string): string {
  if (/^blob:/i.test(raw)) return 'blob';
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//.exec(raw);

  return match?.[1]?.toLowerCase() ?? '';
}

function buildGatewayPlaybackUrl(gatewayTemplate: string, sourceUrl: string): string {
  const trimmed = gatewayTemplate.trim();
  const encoded = encodeURIComponent(sourceUrl);

  if (trimmed.includes('{url}')) {
    return trimmed.replace(/\{url\}/g, encoded);
  }

  const sep = trimmed.includes('?') ? '&' : '?';

  return `${trimmed}${sep}source=${encoded}`;
}

function detectHttpFormat(url: string): { format: 'hls' | 'dash' | 'smooth' | 'direct'; adaptive: boolean } {
  if (/\.m3u8?(?:$|[?#])/i.test(url)) return { format: 'hls', adaptive: true };
  if (/\.mpd(?:$|[?#])/i.test(url)) return { format: 'dash', adaptive: true };
  if (/\.ism(?:\/manifest|c)?(?:$|[?#])/i.test(url)) return { format: 'smooth', adaptive: true };

  return { format: 'direct', adaptive: false };
}

/**
 * Classifies and resolves any VLC network stream URL (`http`, `https`, `rtsp`, `rtmp`, `srt`,
 * `rtp`, `udp`, `mms`, `smb`, `ftp`, `sftp`, `nfs`, `icy`, `shout`) or YouTube URL into an
 * executable browser playback plan (`shaka-adaptive`, `native-html5`, `youtube-embed`, or
 * `remux-gateway`).
 */
export function resolveNetworkStream(
  rawUrl: string,
  options: ResolveNetworkStreamOptions = {},
): ParsedNetworkStream {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) {
    throw new TypeError('resolveNetworkStream: stream URL must be a non-empty string.');
  }

  if (UNSAFE_SCHEME_RE.test(trimmed)) {
    throw new TypeError('resolveNetworkStream: unsafe URL scheme is not allowed.');
  }

  const scheme = extractScheme(trimmed);
  if (!SUPPORTED_VLC_PROTOCOLS.has(scheme as VlcNetworkProtocol)) {
    throw new TypeError(
      `resolveNetworkStream: unsupported protocol "${scheme || 'unknown'}". Expected an HTTP(S), YouTube, or VLC network URL.`,
    );
  }

  const protocol = scheme as VlcNetworkProtocol;
  const vlcFallbackUrl = `vlc://${trimmed.replace(/^https?:\/\//i, '')}`;

  if (protocol === 'blob') {
    return {
      rawUrl: trimmed,
      protocol,
      strategy: 'native-html5',
      format: 'direct',
      playableUrl: trimmed,
      isLive: false,
      requiresGateway: false,
      gatewayGuidance: null,
      vlcFallbackUrl,
      youtube: null,
    };
  }

  const youtube = parseYouTubeUrl(trimmed, { autoplay: options.autoplay, origin: options.origin });
  if (youtube) {
    const gateway = options.streamGatewayUrl?.trim() || '';
    const playableUrl = gateway ? buildGatewayPlaybackUrl(gateway, youtube.canonicalUrl) : null;

    return {
      rawUrl: trimmed,
      protocol,
      strategy: 'remux-gateway',
      format: 'hls',
      playableUrl,
      isLive: youtube.isLive,
      requiresGateway: !playableUrl,
      gatewayGuidance: playableUrl
        ? null
        : 'Third-party iframe embeds are disabled so OpenClient controls always own playback. Browsers cannot play YouTube watch pages directly inside <video>; configure a Stream Gateway URL (e.g., local FFmpeg/MediaMTX HLS proxy), paste a direct .m3u8/.mpd/.mp4 URL, or drop a local video file on Open Media.',
      vlcFallbackUrl,
      youtube,
    };
  }

  if (protocol === 'icy' || protocol === 'shout') {
    const httpStreamUrl = trimmed.replace(/^(?:icy|shout):\/\//i, 'http://');

    return {
      rawUrl: trimmed,
      protocol,
      strategy: 'native-html5',
      format: 'direct',
      playableUrl: httpStreamUrl,
      isLive: true,
      requiresGateway: false,
      gatewayGuidance: null,
      vlcFallbackUrl,
      youtube: null,
    };
  }

  if (GATEWAY_ONLY_PROTOCOLS.has(protocol)) {
    const gateway = options.streamGatewayUrl?.trim() || '';
    const playableUrl = gateway ? buildGatewayPlaybackUrl(gateway, trimmed) : null;
    const isLive = LIVE_HINT_PROTOCOLS.has(protocol);

    return {
      rawUrl: trimmed,
      protocol,
      strategy: 'remux-gateway',
      format: 'hls',
      playableUrl,
      isLive,
      requiresGateway: !playableUrl,
      gatewayGuidance: playableUrl
        ? null
        : `Browsers cannot open raw ${protocol}:// sockets directly. Configure streamGatewayUrl (e.g., MediaMTX or FFmpeg HLS remux proxy) or open via VLC handoff.`,
      vlcFallbackUrl,
      youtube: null,
    };
  }

  const detected = detectHttpFormat(trimmed);

  return {
    rawUrl: trimmed,
    protocol,
    strategy: detected.adaptive ? 'shaka-adaptive' : 'native-html5',
    format: detected.format,
    playableUrl: trimmed,
    isLive: detected.format === 'hls' && /live/i.test(trimmed),
    requiresGateway: false,
    gatewayGuidance: null,
    vlcFallbackUrl,
    youtube: null,
  };
}
