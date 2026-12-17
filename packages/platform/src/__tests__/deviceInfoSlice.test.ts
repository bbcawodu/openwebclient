import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import {
  CLIENT_CLASSES,
  DEVICE_CONTEXT_GETTERS,
  DeployedDeviceKey,
  getCurrentDeviceContext,
  initialDeviceInfoState,
  resolveDeviceContextKey,
  selectClientClass,
  selectDeviceContext,
  selectIsAnOldDevice,
  selectTargetId,
} from '../../../../dist-lib/platform/index.js';

describe('DeviceInfoSlice & supportedDevices', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('detects platforms cleanly by user-agent, runtime API, or explicit target key', () => {
    assert.equal(resolveDeviceContextKey({ userAgent: 'Mozilla/5.0 SMART-TV; Tizen 6.0' }), DeployedDeviceKey.TIZEN);
    assert.equal(resolveDeviceContextKey({ runtimeGlobal: { webOS: {} } }), DeployedDeviceKey.WEBOS);
    assert.equal(resolveDeviceContextKey({ userAgent: 'PlayStation 5/1.0' }), DeployedDeviceKey.PLAYSTATION);
    assert.equal(resolveDeviceContextKey({ userAgent: 'Xbox Series X' }), DeployedDeviceKey.XBOX);
    assert.equal(resolveDeviceContextKey({ deployedDeviceKey: DeployedDeviceKey.VIDAA }), DeployedDeviceKey.VIDAA);
    assert.equal(resolveDeviceContextKey({ deployedDeviceKey: DeployedDeviceKey.VIZIO }), DeployedDeviceKey.VIZIO);
    assert.equal(resolveDeviceContextKey({ deployedDeviceKey: DeployedDeviceKey.SKY }), DeployedDeviceKey.SKY);
    assert.equal(resolveDeviceContextKey({ deployedDeviceKey: DeployedDeviceKey.TITANOS }), DeployedDeviceKey.TITANOS);
    assert.equal(resolveDeviceContextKey({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)' }), DeployedDeviceKey.MOBILE_WEB);
    assert.equal(resolveDeviceContextKey({}), DeployedDeviceKey.DESKTOP_WEB);
  });

  it('registers context getters for all 10 supported platform families', () => {
    const keys = Object.keys(DEVICE_CONTEXT_GETTERS);
    for (const expected of Object.values(DeployedDeviceKey)) {
      assert.ok(keys.includes(expected), `missing getter for ${expected}`);
    }
  });

  it('spreads safe defaults, sets low-spec profile on Tizen 4.0, and survives script errors silently', async () => {
    const warnSpy = mock.method(console, 'warn', () => {});
    const ctx = await getCurrentDeviceContext({
      deployedDeviceKey: DeployedDeviceKey.TIZEN,
      userAgent: 'SMART-TV; Tizen 4.0',
      loadScripts: async () => {
        throw new Error('simulated vendor script failure');
      },
    });

    assert.equal(ctx.targetId, DeployedDeviceKey.TIZEN);
    assert.equal(ctx.isAnOldDevice, true);
    assert.equal(ctx.playbackProfile.lowMemoryMode, true);
    assert.equal(ctx.safeAreaInsetPx >= 0, true);
    assert.equal(warnSpy.mock.callCount(), 1);
  });

  it('exposes atomic selectors that read normalized state safely without throwing', () => {
    const mockState = {
      deviceInfo: {
        ...initialDeviceInfoState,
        deviceContext: {
          ...initialDeviceInfoState.deviceContext,
          targetId: 'webos',
          clientClass: CLIENT_CLASSES.SMART_TV,
          isAnOldDevice: false,
        },
      },
    };
    assert.equal(selectDeviceContext(mockState).targetId, 'webos');
    assert.equal(selectTargetId(mockState), 'webos');
    assert.equal(selectClientClass(mockState), 'smart-tv');
    assert.equal(selectIsAnOldDevice(mockState), false);
    assert.equal(selectTargetId({}), 'desktop-web');
  });
});
