import { FetchDeviceInfoStatus } from '../enums.js';
import { initialDeviceInfoState } from '../state/initialState.js';

export const selectDeviceInfo = (state) =>
  state?.deviceInfo ?? {
    deviceContext: state?.device ?? initialDeviceInfoState.deviceContext,
    fetchDeviceInfoStatus:
      state?.fetchDeviceInfoStatus ?? FetchDeviceInfoStatus.IDLE,
  };

export const selectDeviceContext = (state) =>
  selectDeviceInfo(state).deviceContext;

export const selectTargetId = (state) => selectDeviceContext(state).targetId;

export const selectClientClass = (state) =>
  selectDeviceContext(state).clientClass;

export const selectVideoCapabilityProfile = (state) =>
  selectDeviceContext(state).videoCapabilityProfile ??
  selectDeviceContext(state).playbackProfile;

export const selectPlaybackProfile = (state) =>
  selectDeviceContext(state).playbackProfile;

export const selectIsAnOldDevice = (state) =>
  Boolean(selectDeviceContext(state).isAnOldDevice);

export const selectIsTTSEnabled = (state) =>
  Boolean(selectDeviceContext(state).isTTSEnabled);

export const selectIsNativeKeyboardPresent = (state) =>
  Boolean(selectDeviceContext(state).isNativeKeyboardPresent);

export const selectRequiresVirtualKeyboard = (state) =>
  Boolean(selectDeviceContext(state).requiresVirtualKeyboard);

export const selectSafeAreaInsetPx = (state) =>
  selectDeviceContext(state).safeAreaInsetPx ?? 0;

export const selectDRMs = (state) => selectDeviceContext(state).DRMs ?? [];

export const selectExitAppCallback = (state) =>
  selectDeviceContext(state).exitAppCallback;

export const selectSpeakUsingTTS = (state) =>
  selectDeviceContext(state).speakUsingTTS;

export const selectLoadDeviceScripts = (state) =>
  selectDeviceContext(state).loadDeviceScripts;

export const selectFetchDeviceInfoStatus = (state) =>
  selectDeviceInfo(state).fetchDeviceInfoStatus;

export const selectIsFetchDeviceInfoDone = (state) => {
  const status = selectFetchDeviceInfoStatus(state);
  return (
    status !== FetchDeviceInfoStatus.IDLE &&
    status !== FetchDeviceInfoStatus.LOADING
  );
};
