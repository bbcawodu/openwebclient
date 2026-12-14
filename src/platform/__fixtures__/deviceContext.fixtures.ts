import { mockFactory } from '../../core/mockFactory.ts';
import { initialDeviceInfoState } from '../state/initialState.ts';
import type { DeviceContext, VideoCapabilityProfile } from '../types.ts';

export type MockDeviceContextOverrides = Partial<DeviceContext> & {
  videoCapabilityProfile?: Partial<VideoCapabilityProfile>;
  playbackProfile?: Partial<VideoCapabilityProfile>;
};

export const mockDeviceContext = (args: MockDeviceContextOverrides = {}): DeviceContext => {
  const videoCapabilityProfile: VideoCapabilityProfile = {
    ...initialDeviceInfoState.deviceContext.videoCapabilityProfile,
    ...(args.videoCapabilityProfile ?? {}),
  };
  const playbackProfile: VideoCapabilityProfile = {
    ...initialDeviceInfoState.deviceContext.playbackProfile,
    ...(args.playbackProfile ?? args.videoCapabilityProfile ?? {}),
  };
  const base = mockFactory<Record<string, unknown>>({
    ...initialDeviceInfoState.deviceContext,
    id: 'device-fixture-001',
  })({
    ...args,
    videoCapabilityProfile,
    playbackProfile,
  });
  return base as unknown as DeviceContext;
};
