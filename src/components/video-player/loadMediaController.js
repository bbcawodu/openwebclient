import { parseBif } from '../../media/bifParser.js';
import { parseSubtitles } from '../../media/subtitleParser.js';
import { createVideoElementDriver } from '../../media/driver/index.js';

export async function loadPlayerMedia(
  host,
  {
    streamUrl,
    format = 'direct',
    drm = null,
    deviceContext = null,
    eventBus = null,
    shakaModule = null,
    subtitlesText = null,
    subtitlesUrl = null,
    bifBuffer = null,
    autoplay = false,
  } = {},
) {
  host.ensureDom();
  if (!host._els?.video || !streamUrl) return null;

  host._errorMessage = '';
  if (subtitlesText) {
    host._cues = parseSubtitles(subtitlesText);
  } else if (subtitlesUrl && typeof fetch === 'function') {
    const res = await fetch(subtitlesUrl).catch(() => null);
    host._cues = res?.ok ? parseSubtitles(await res.text()) : [];
  }

  if (bifBuffer) {
    try {
      host._bif = parseBif(bifBuffer);
    } catch {
      host._bif = null;
    }
  }

  if (!host._driver) {
    host._driver = createVideoElementDriver({
      videoElement: host._els.video,
      deviceContext,
      eventBus,
      shakaModule,
    });
  }

  try {
    const result = await host._driver.loadStream({
      streamUrl,
      format,
      drm,
      autoplay,
    });
    host._qos = host._driver.getQos();
    const shakaLangs = result.adapter?.getAudioLanguages?.();
    if (Array.isArray(shakaLangs) && shakaLangs.length > 0) {
      host._state = { ...host._state, audioTracks: shakaLangs };
    }
    host.updateView();
    return result;
  } catch (err) {
    host._errorMessage = err instanceof Error ? err.message : String(err);
    host.updateView();
    return null;
  }
}
