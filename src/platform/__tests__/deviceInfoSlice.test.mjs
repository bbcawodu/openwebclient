import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DeployedDevice,
  FetchDeviceInfoStatus,
  getCurrentDeviceContext,
  selectDeviceContext,
  selectExitAppCallback,
  selectIsAnOldDevice,
  selectIsFetchDeviceInfoDone,
  selectVideoCapabilityProfile,
} from '../index.js';
import { mockDeviceContext } from '../__fixtures__/deviceContext.fixtures.js';
import { getIsTizenDevice } from '../supportedDevices/tizen/deviceDetection/index.js';
import { getIsWebOSDevice } from '../supportedDevices/webos/deviceDetection/index.js';

test('DeviceInfoSlice signal-separated detection identifies platforms by UA, API, or explicit key', () => {
  assert.equal(getIsTizenDevice({ userAgent: 'Mozilla/5.0 (SMART-TV; Tizen 4.0)' }), true);
  assert.equal(getIsTizenDevice({ runtimeGlobal: { tizen: {} } }), true);
  assert.equal(getIsTizenDevice({ deployedDeviceKey: DeployedDevice.TIZEN }), true);
  assert.equal(getIsTizenDevice({ userAgent: 'Mozilla/5.0 Chrome/122' }), false);

  assert.equal(getIsWebOSDevice({ runtimeGlobal: { webOS: {} } }), true);
  assert.equal(getIsWebOSDevice({ userAgent: 'Web0S; Linux/SmartTV' }), true);
});

test('getCurrentDeviceContext spreads safe defaults, sets low-spec profile on Tizen 4.0, and survives script errors', async () => {
  const sut = await getCurrentDeviceContext({
    userAgent: 'Mozilla/5.0 (SMART-TV; Linux; Tizen 4.0)',
    loadScripts: async () => {
      throw new Error('simulated vendor script failure');
    },
  });

  assert.equal(sut.targetId, DeployedDevice.TIZEN);
  assert.equal(sut.isAnOldDevice, true);
  assert.equal(sut.videoCapabilityProfile.reduceVideoMemory, true);
  assert.equal(typeof sut.exitAppCallback, 'function');
  assert.equal(typeof sut.onLoggedInCallback, 'function');
  assert.equal(typeof sut.speakUsingTTS, 'function');
});

test('atomic DeviceInfo selectors read normalized state without nested traversal', () => {
  const ctx = mockDeviceContext({
    targetId: DeployedDevice.VIDAA,
    isAnOldDevice: true,
  });
  const state = {
    deviceInfo: {
      deviceContext: ctx,
      fetchDeviceInfoStatus: FetchDeviceInfoStatus.SUCCEEDED,
    },
  };

  assert.equal(selectDeviceContext(state).targetId, DeployedDevice.VIDAA);
  assert.equal(selectIsAnOldDevice(state), true);
  assert.equal(selectIsFetchDeviceInfoDone(state), true);
  assert.equal(typeof selectExitAppCallback(state), 'function');
  assert.equal(selectVideoCapabilityProfile(state).maxBitrateKbps > 0, true);
});
