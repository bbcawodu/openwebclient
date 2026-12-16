import { mockFactory } from '@openwebclient/core/mockFactory';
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
  return mockFactory<DeviceContext>({
    ...initialDeviceInfoState.deviceContext,
    id: 'device-fixture-001',
  })({
    ...args,
    videoCapabilityProfile,
    playbackProfile,
  });
};
