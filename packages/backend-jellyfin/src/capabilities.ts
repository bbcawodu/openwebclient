import type { DeviceContext } from '@openwebclient/platform/types';
import { createCapabilityMap } from '@openwebclient/backend-contract/contract';

export const JELLYFIN_CAPABILITIES = createCapabilityMap({
  emailPasswordAuth: true,
  devicePinAuth: false,
  qrPairing: true,
  quickConnect: true,
  multiProfile: false,
  multiLibrary: true,
  directPlayTranscode: true,
  liveTvEpg: true,
  dvrTimers: true,
  syncPlay: true,
  remoteCast: true,
  offlineDownloads: true,
  audioQueue: true,
  collections: true,
  playlists: true,
  concurrentStreamLease: false,
  adBreaks: false,
  markPlayed: true,
  reviewsAndRatings: false,
  serverAdmin: true,
});

export function buildJellyfinDeviceProfile({
  deviceContext,
  deviceName,
}: {
  deviceContext?: Pick<DeviceContext, 'label' | 'playbackProfile'> | null;
  deviceName: string;
}) {
  const maxBitrate =
    (deviceContext?.playbackProfile?.maxBitrateKbps || 12000) * 1000;
  return {
    Name: deviceContext?.label || deviceName,
    MaxStreamingBitrate: maxBitrate,
    DirectPlayProfiles: [
      {
        Container: 'mp4,m4v,webm',
        Type: 'Video',
        VideoCodec: 'h264,vp9,av1',
        AudioCodec: 'aac,mp3,opus',
      },
      { Container: 'mp3,flac,ogg,aac', Type: 'Audio' },
    ],
    TranscodingProfiles: [
      {
        Container: 'ts',
        Type: 'Video',
        VideoCodec: 'h264',
        AudioCodec: 'aac',
        Protocol: 'hls',
      },
    ],
    SubtitleProfiles: [
      { Format: 'vtt', Method: 'External' },
      { Format: 'ass', Method: 'External' },
      { Format: 'srt', Method: 'External' },
    ],
  };
}
