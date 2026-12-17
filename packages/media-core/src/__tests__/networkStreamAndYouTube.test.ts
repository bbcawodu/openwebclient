import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SUPPORTED_VLC_PROTOCOLS,
  createYouTubeEmbedAdapter,
  parseM3uPlaylist,
  parseYouTubeTimeParam,
  parseYouTubeUrl,
  resolveNetworkStream,
} from '../../../../dist-lib/index.js';

describe('parseYouTubeUrl & parseYouTubeTimeParam', () => {
  it('should normalize watch, youtu.be, shorts, live, embed, and music.youtube.com URLs into youtube-nocookie embeds', () => {
    const watch = parseYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s&list=PL123', { autoplay: true });
    assert.equal(watch?.videoId, 'dQw4w9WgXcQ');
    assert.equal(watch?.startSec, 90);
    assert.equal(watch?.playlistId, 'PL123');
    assert.equal(watch?.isLive, false);
    assert.ok(watch?.embedUrl.startsWith('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?'));
    assert.ok(watch?.embedUrl.includes('autoplay=1'));
    assert.ok(watch?.embedUrl.includes('start=90'));
    assert.ok(watch?.embedUrl.includes('list=PL123'));

    assert.equal(parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ?t=45')?.startSec, 45);
    assert.equal(parseYouTubeUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ')?.isShort, true);
    assert.equal(parseYouTubeUrl('https://www.youtube.com/live/dQw4w9WgXcQ')?.isLive, true);
    assert.equal(parseYouTubeUrl('https://music.youtube.com/watch?v=dQw4w9WgXcQ')?.videoId, 'dQw4w9WgXcQ');
    assert.equal(parseYouTubeUrl('https://www.youtube.com/embed/dQw4w9WgXcQ')?.videoId, 'dQw4w9WgXcQ');
    assert.equal(parseYouTubeTimeParam('1h2m3s'), 3723);
    assert.equal(parseYouTubeUrl('https://example.com/watch?v=dQw4w9WgXcQ'), null);
  });
});

describe('resolveNetworkStream (VLC protocols + YouTube)', () => {
  it('should classify HTTP(S) HLS, DASH, Smooth Streaming, progressive files, and Icecast/SHOUTcast links', () => {
    const hls = resolveNetworkStream('https://cdn.example.com/live/master.m3u8');
    assert.equal(hls.strategy, 'shaka-adaptive');
    assert.equal(hls.format, 'hls');
    assert.equal(hls.isLive, true);

    const dash = resolveNetworkStream('https://cdn.example.com/movie/manifest.mpd');
    assert.equal(dash.strategy, 'shaka-adaptive');
    assert.equal(dash.format, 'dash');

    const smooth = resolveNetworkStream('https://cdn.example.com/video.ism/Manifest');
    assert.equal(smooth.strategy, 'shaka-adaptive');
    assert.equal(smooth.format, 'smooth');

    const mp4 = resolveNetworkStream('https://cdn.example.com/media/solaris.mkv');
    assert.equal(mp4.strategy, 'native-html5');
    assert.equal(mp4.format, 'direct');

    const icy = resolveNetworkStream('icy://radio.example.com:8000/stream');
    assert.equal(icy.strategy, 'native-html5');
    assert.equal(icy.playableUrl, 'http://radio.example.com:8000/stream');
    assert.equal(icy.isLive, true);

    const localBlob = resolveNetworkStream('blob:https://openclient.local/clip-123');
    assert.equal(localBlob.strategy, 'native-html5');
    assert.equal(localBlob.protocol, 'blob');
    assert.equal(localBlob.requiresGateway, false);

    const ytNoGw = resolveNetworkStream('https://youtu.be/dQw4w9WgXcQ');
    assert.equal(ytNoGw.strategy, 'remux-gateway');
    assert.equal(ytNoGw.requiresGateway, true);
    assert.equal(ytNoGw.playableUrl, null);
    assert.ok(ytNoGw.gatewayGuidance?.includes('iframe embeds are disabled'));

    const ytWithGw = resolveNetworkStream('https://youtu.be/dQw4w9WgXcQ', {
      streamGatewayUrl: 'http://localhost:8097/stream?url={url}',
    });
    assert.equal(ytWithGw.strategy, 'remux-gateway');
    assert.equal(ytWithGw.requiresGateway, false);
    assert.ok(ytWithGw.playableUrl?.includes('youtube.com'));
  });

  it('should accept every VLC native transport protocol and rewrite through streamGatewayUrl when configured', () => {
    const nativeVlcSamples = [
      'rtsp://cam.local:554/stream1',
      'rtsps://cam.local:322/secure',
      'rtmp://ingest.example.com/live/key',
      'rtmps://ingest.example.com/live/key',
      'srt://broadcast.example.com:9000?mode=caller',
      'rtp://239.0.0.1:5004',
      'udp://@239.0.0.1:1234',
      'mms://legacy.example.com/feed',
      'smb://nas.local/Movies/Solaris.mkv',
      'sftp://nas.local/media/clip.mp4',
      'ftp://files.example.com/clip.mp4',
      'nfs://nas.local/export/media/clip.mp4',
    ];

    assert.ok(SUPPORTED_VLC_PROTOCOLS.size >= 20);

    for (const url of nativeVlcSamples) {
      const noGateway = resolveNetworkStream(url);
      assert.equal(noGateway.strategy, 'remux-gateway');
      assert.equal(noGateway.requiresGateway, true);
      assert.equal(noGateway.playableUrl, null);
      assert.ok(noGateway.gatewayGuidance?.includes('streamGatewayUrl'));
      assert.ok(noGateway.vlcFallbackUrl.startsWith('vlc://'));

      const withTemplate = resolveNetworkStream(url, {
        streamGatewayUrl: 'https://gateway.local/hls/{url}/index.m3u8',
      });
      assert.equal(withTemplate.requiresGateway, false);
      assert.equal(withTemplate.format, 'hls');
      assert.ok(withTemplate.playableUrl?.includes(encodeURIComponent(url)));

      const withQuery = resolveNetworkStream(url, {
        streamGatewayUrl: 'https://gateway.local/remux',
      });
      assert.equal(withQuery.playableUrl, `https://gateway.local/remux?source=${encodeURIComponent(url)}`);
    }
  });

  it('should reject empty, unknown, and unsafe URL schemes', () => {
    assert.throws(() => resolveNetworkStream(''), TypeError);
    assert.throws(() => resolveNetworkStream('javascript:alert(1)'), TypeError);
    assert.throws(() => resolveNetworkStream('data:text/html,<h1>x</h1>'), TypeError);
    assert.throws(() => resolveNetworkStream('gopher://old.example.com'), TypeError);
  });
});

describe('createYouTubeEmbedAdapter', () => {
  it('should mount iframe src, send YouTube IFrame postMessage commands, and tear down cleanly', () => {
    const messages: Array<{ msg: { func?: string }; origin: string }> = [];
    const iframe = {
      src: '',
      style: { display: 'none' },
      contentWindow: {
        postMessage(msg: string, origin: string) {
          messages.push({ msg: JSON.parse(msg), origin });
        },
      },
    };
    const descriptor = parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ');
    assert.ok(descriptor);

    const adapter = createYouTubeEmbedAdapter(iframe, descriptor);
    assert.equal(iframe.src, descriptor.embedUrl);
    assert.equal(iframe.style.display, 'block');

    adapter.play();
    adapter.pause();
    adapter.seekTo(42);
    adapter.mute();
    adapter.unMute();
    adapter.setPlaybackRate(1.5);

    assert.deepEqual(
      messages.map((m) => m.msg.func),
      ['playVideo', 'pauseVideo', 'seekTo', 'mute', 'unMute', 'setPlaybackRate'],
    );
    assert.equal(messages[0]?.origin, 'https://www.youtube-nocookie.com');

    adapter.destroy?.();
    assert.equal(iframe.src, 'about:blank');
    assert.equal(iframe.style.display, 'none');
  });
});

describe('parseM3uPlaylist', () => {
  it('should parse #EXTM3U IPTV playlists, preserve group/logo metadata, and filter unsafe or non-HTTPS streams', () => {
    const m3u = [
      '#EXTM3U',
      '#EXTINF:-1 tvg-id="nhk" tvg-logo="https://img/nhk.png" group-title="Japan",NHK World-Japan',
      'https://media-tyo.hls.nhkworld.jp/hls/wp/live/master.m3u8',
      '#EXTINF:-1 group-title="Bad",Unsafe',
      'javascript:alert(1)',
      '#EXTINF:-1 group-title="Legacy",HTTP Feed',
      'http://legacy.example.com/live.m3u8',
    ].join('\n');

    const httpsOnly = parseM3uPlaylist(m3u, { httpsOnly: true });
    assert.equal(httpsOnly.length, 1);
    assert.equal(httpsOnly[0]?.id, 'nhk');
    assert.equal(httpsOnly[0]?.title, 'NHK World-Japan');
    assert.equal(httpsOnly[0]?.group, 'Japan');
    assert.equal(httpsOnly[0]?.logoUrl, 'https://img/nhk.png');

    const allHttp = parseM3uPlaylist(m3u, { httpsOnly: false });
    assert.equal(allHttp.length, 2);
  });
});
