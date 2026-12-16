import type { AdCreative, AdPod } from '@openwebclient/media-core/adBreakManager';

/** Linear video asset variant declared inside a VAST `<MediaFile>` element. */
export interface VastMediaFile {
  url: string;
  type: string;
  bitrate?: number;
  width?: number;
  height?: number;
}

/** Parsed VAST linear ad creative with impression URLs, tracking beacons, and media files. */
export interface VastParsedAd extends AdCreative {
  title: string;
  impressions: string[];
  trackingEvents: Record<string, string[]>;
  mediaFiles: VastMediaFile[];
  clickThroughUrl: string | null;
}

/** Parsed VAST 3.0/4.x response exposing creatives and conversion to an `AdPod`. */
export interface ParsedVastResponse {
  version: string;
  ads: VastParsedAd[];
  toAdPod(podId?: string): AdPod;
}
