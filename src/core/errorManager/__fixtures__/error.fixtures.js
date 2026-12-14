import { mockFactory } from '../../mockFactory.js';
import {
  AppErrorCodes,
  ERROR_CATEGORIES,
  ErrorCodesService,
} from '../constants.js';

export const mockClientErrorInput = (args = {}) =>
  mockFactory({
    code: 'ERR_PLAYBACK_STALL',
    message: 'Stream stalled during segment fetch',
    category: ERROR_CATEGORIES.PLAYBACK,
    serviceCode: ErrorCodesService.PLAYER_SERVICE,
    appErrorCode: AppErrorCodes.PLAY_STREAM_ERROR,
    routePath: '/watch/ep-1',
    recoverable: true,
    ...args,
  })(args);
