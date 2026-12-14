import { normalizeMediaItem } from '../contract.js';

export function createStreamingOttPlaybackAndEcosystem({
  request,
  deviceContext,
}) {
  return {
    playback: {
      async resolvePlaybackInfo(
        itemId,
        { preferredAudio = 'en-US', preferredSubtitle = 'off' } = {},
      ) {
        const data = await request(
          'GET',
          `/playback/v2/${encodeURIComponent(itemId)}/play`,
          {
            query: {
              audio: preferredAudio,
              subtitle: preferredSubtitle,
              max_bitrate: deviceContext?.playbackProfile?.maxBitrateKbps,
            },
          },
        );
        return {
          itemId,
          streamUrl: data.url,
          format: data.format || 'dash',
          playMethod: 'DirectStream',
          sessionToken: data.token,
          drm: data.drm || null,
          audioTracks: data.audio_tracks || ['en-US', 'ja-JP'],
          subtitleTracks: data.subtitle_tracks || ['off', 'en-US', 'es-419'],
          skipSegments: data.skip_segments || [],
          trickplayCues: data.bif_cues || [],
          adBreaks: data.ad_breaks || [],
          maxConcurrentStreams: data.max_concurrent_streams ?? 4,
          activeStreams: data.active_streams ?? 1,
        };
      },
      async reportProgress({ itemId, positionSec, state, sessionToken }) {
        return request(
          'POST',
          `/playback/v2/${encodeURIComponent(itemId)}/heartbeat`,
          { body: { playhead: positionSec, state, token: sessionToken } },
        );
      },
      async stopPlayback({ itemId, positionSec, sessionToken }) {
        return request(
          'DELETE',
          `/playback/v2/${encodeURIComponent(itemId)}/session`,
          { body: { playhead: positionSec, token: sessionToken } },
        );
      },
    },

    liveTv: {
      async getChannels() {
        const data = await request('GET', '/content/v2/live/channels');
        return (data.items || []).map(normalizeMediaItem);
      },
      async getGuide({ startIso, endIso } = {}) {
        const data = await request('GET', '/content/v2/live/schedule', {
          query: { start: startIso, end: endIso },
        });
        return data.programs || [];
      },
      async listTimers() {
        return [];
      },
      async scheduleTimer() {
        throw new Error(
          'DVR recording timers are not supported by this OTT backend.',
        );
      },
    },

    syncPlay: {
      async listGroups() {
        return [];
      },
      async createGroup() {
        throw new Error(
          'SyncPlay watch parties are not supported by this OTT backend.',
        );
      },
      async joinGroup() {
        throw new Error(
          'SyncPlay watch parties are not supported by this OTT backend.',
        );
      },
      async leaveGroup() {
        return { left: true };
      },
      async sendCommand() {
        throw new Error(
          'SyncPlay watch parties are not supported by this OTT backend.',
        );
      },
    },

    sessions: {
      async listRemoteSessions() {
        return [];
      },
      async sendRemoteCommand() {
        throw new Error(
          'Remote session casting is not supported by this OTT backend.',
        );
      },
    },

    downloads: {
      async requestOfflineEntitlement(itemId) {
        return request(
          'POST',
          `/offline/v1/downloads/${encodeURIComponent(itemId)}/entitlement`,
        );
      },
    },

    admin: {
      async getServerInfo() {
        return { provider: 'streaming-ott', managedCloud: true };
      },
      async triggerLibraryRefresh() {
        throw new Error(
          'Server library refresh is not supported by managed OTT backends.',
        );
      },
    },
  };
}
