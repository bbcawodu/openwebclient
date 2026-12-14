import { DeployedDeviceKey } from '../enums.js';
import { getDeviceContext as getDefaultDeviceContext } from './default/index.js';
import { getDeviceContext as getMobileWebDeviceContext } from './mobileWeb/index.js';
import { getDeviceContext as getPlayStationDeviceContext } from './playstation/index.js';
import { getDeviceContext as getSkyDeviceContext } from './sky/index.js';
import { getDeviceContext as getTitanOSDeviceContext } from './titanos/index.js';
import { getDeviceContext as getTizenDeviceContext } from './tizen/index.js';
import { getDeviceContext as getVidaaDeviceContext } from './vidaa/index.js';
import { getDeviceContext as getVizioDeviceContext } from './vizio/index.js';
import { getDeviceContext as getWebOSDeviceContext } from './webos/index.js';
import { getDeviceContext as getXboxDeviceContext } from './xbox/index.js';

export const DEVICE_CONTEXT_GETTERS = Object.freeze({
  [DeployedDeviceKey.DESKTOP_WEB]: getDefaultDeviceContext,
  [DeployedDeviceKey.MOBILE_WEB]: getMobileWebDeviceContext,
  [DeployedDeviceKey.TIZEN]: getTizenDeviceContext,
  [DeployedDeviceKey.WEBOS]: getWebOSDeviceContext,
  [DeployedDeviceKey.VIDAA]: getVidaaDeviceContext,
  [DeployedDeviceKey.VIZIO]: getVizioDeviceContext,
  [DeployedDeviceKey.SKY]: getSkyDeviceContext,
  [DeployedDeviceKey.TITANOS]: getTitanOSDeviceContext,
  [DeployedDeviceKey.PLAYSTATION]: getPlayStationDeviceContext,
  [DeployedDeviceKey.XBOX]: getXboxDeviceContext,
});
