import { DeployedDeviceKey } from '../enums.ts';
import type {
  DeployedDeviceValue,
  DeviceContext,
  DeviceContextOptions,
} from '../types.ts';
import { getDeviceContext as getClaroDeviceContext } from './claro/index.ts';
import { getDeviceContext as getDefaultDeviceContext } from './default/index.ts';
import { getDeviceContext as getFetchTvDeviceContext } from './fetchtv/index.ts';
import { getDeviceContext as getFireboltDeviceContext } from './firebolt/index.ts';
import { getDeviceContext as getMobileWebDeviceContext } from './mobileWeb/index.ts';
import { getDeviceContext as getPlayStationDeviceContext } from './playstation/index.ts';
import { getDeviceContext as getSkyDeviceContext } from './sky/index.ts';
import { getDeviceContext as getTitanOSDeviceContext } from './titanos/index.ts';
import { getDeviceContext as getTizenDeviceContext } from './tizen/index.ts';
import { getDeviceContext as getVewdDeviceContext } from './vewd/index.ts';
import { getDeviceContext as getVidaaDeviceContext } from './vidaa/index.ts';
import { getDeviceContext as getVizioDeviceContext } from './vizio/index.ts';
import { getDeviceContext as getWebOSDeviceContext } from './webos/index.ts';
import { getDeviceContext as getXboxDeviceContext } from './xbox/index.ts';

export type DeviceContextGetter = (options?: DeviceContextOptions) => DeviceContext;

/** Registry mapping every canonical `DeployedDeviceValue` target key to its context factory. */
export const DEVICE_CONTEXT_GETTERS: Readonly<Record<DeployedDeviceValue, DeviceContextGetter>> =
  Object.freeze({
    [DeployedDeviceKey.DESKTOP_WEB]: getDefaultDeviceContext,
    [DeployedDeviceKey.MOBILE_WEB]: getMobileWebDeviceContext,
    [DeployedDeviceKey.TIZEN]: getTizenDeviceContext,
    [DeployedDeviceKey.WEBOS]: getWebOSDeviceContext,
    [DeployedDeviceKey.VIDAA]: getVidaaDeviceContext,
    [DeployedDeviceKey.VIZIO]: getVizioDeviceContext,
    [DeployedDeviceKey.SKY]: getSkyDeviceContext,
    [DeployedDeviceKey.TITANOS]: getTitanOSDeviceContext,
    [DeployedDeviceKey.FIREBOLT]: getFireboltDeviceContext,
    [DeployedDeviceKey.VEWD]: getVewdDeviceContext,
    [DeployedDeviceKey.FETCHTV]: getFetchTvDeviceContext,
    [DeployedDeviceKey.CLARO]: getClaroDeviceContext,
    [DeployedDeviceKey.PLAYSTATION]: getPlayStationDeviceContext,
    [DeployedDeviceKey.XBOX]: getXboxDeviceContext,
  });
