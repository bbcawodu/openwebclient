import { FetchDeviceInfoStatus } from '../enums.ts';
import { initialDeviceInfoState } from '../state/initialState.ts';
import type {
  DeviceContext,
  DeviceInfoSlice,
  FetchDeviceInfoStatusValue,
  VideoCapabilityProfile,
} from '../types.ts';

/** Minimal store root shape accepted by platform device-info selectors. */
export interface DeviceStateLike {
  deviceInfo?: DeviceInfoSlice;
  device?: DeviceContext;
  fetchDeviceInfoStatus?: FetchDeviceInfoStatusValue;
}

export const selectDeviceInfo = (state?: DeviceStateLike | null): DeviceInfoSlice =>
  state?.deviceInfo ?? {
    deviceContext: state?.device ?? initialDeviceInfoState.deviceContext,
    fetchDeviceInfoStatus:
      state?.fetchDeviceInfoStatus ?? FetchDeviceInfoStatus.IDLE,
  };

export const selectDeviceContext = (state?: DeviceStateLike | null): DeviceContext =>
  selectDeviceInfo(state).deviceContext;

export const selectTargetId = (state?: DeviceStateLike | null): string =>
  selectDeviceContext(state).targetId;

export const selectClientClass = (state?: DeviceStateLike | null): DeviceContext['clientClass'] =>
  selectDeviceContext(state).clientClass;

export const selectVideoCapabilityProfile = (
  state?: DeviceStateLike | null,
): VideoCapabilityProfile =>
  selectDeviceContext(state).videoCapabilityProfile ??
  selectDeviceContext(state).playbackProfile;

export const selectPlaybackProfile = (state?: DeviceStateLike | null): VideoCapabilityProfile =>
  selectDeviceContext(state).playbackProfile;

export const selectIsAnOldDevice = (state?: DeviceStateLike | null): boolean =>
  Boolean(selectDeviceContext(state).isAnOldDevice);

export const selectIsTTSEnabled = (state?: DeviceStateLike | null): boolean =>
  Boolean(selectDeviceContext(state).isTTSEnabled);

export const selectIsNativeKeyboardPresent = (state?: DeviceStateLike | null): boolean =>
  Boolean(selectDeviceContext(state).isNativeKeyboardPresent);

export const selectRequiresVirtualKeyboard = (state?: DeviceStateLike | null): boolean =>
  Boolean(selectDeviceContext(state).requiresVirtualKeyboard);

export const selectSafeAreaInsetPx = (state?: DeviceStateLike | null): number =>
  selectDeviceContext(state).safeAreaInsetPx ?? 0;

export const selectDRMs = (state?: DeviceStateLike | null): readonly string[] =>
  selectDeviceContext(state).DRMs ?? [];

export const selectExitAppCallback = (state?: DeviceStateLike | null) =>
  selectDeviceContext(state).exitAppCallback;

export const selectSpeakUsingTTS = (state?: DeviceStateLike | null) =>
  selectDeviceContext(state).speakUsingTTS;

export const selectLoadDeviceScripts = (state?: DeviceStateLike | null) =>
  selectDeviceContext(state).loadDeviceScripts;

export const selectFetchDeviceInfoStatus = (
  state?: DeviceStateLike | null,
): FetchDeviceInfoStatusValue => selectDeviceInfo(state).fetchDeviceInfoStatus;

export const selectIsFetchDeviceInfoDone = (state?: DeviceStateLike | null): boolean => {
  const status = selectFetchDeviceInfoStatus(state);
  return (
    status !== FetchDeviceInfoStatus.IDLE &&
    status !== FetchDeviceInfoStatus.LOADING
  );
};
