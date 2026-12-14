import { mockFactory } from '../../core/mockFactory.js';
import { initialDeviceInfoState } from '../state/initialState.js';

export const mockDeviceContext = (args = {}) =>
  mockFactory({
    ...initialDeviceInfoState.deviceContext,
    id: 'device-fixture-001',
    videoCapabilityProfile: {
      ...initialDeviceInfoState.deviceContext.videoCapabilityProfile,
      ...(args.videoCapabilityProfile || {}),
    },
    playbackProfile: {
      ...initialDeviceInfoState.deviceContext.playbackProfile,
      ...(args.playbackProfile || args.videoCapabilityProfile || {}),
    },
    ...args,
  })(args);
