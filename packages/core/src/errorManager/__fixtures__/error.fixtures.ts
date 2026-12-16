import { mockFactory } from '../../mockFactory.ts';
import {
  AppErrorCodes,
  ERROR_CATEGORIES,
  ErrorCodesService,
} from '../constants.ts';

export const mockClientErrorInput = (args: Record<string, unknown> = {}) =>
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
