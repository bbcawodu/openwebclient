import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createDefaultClientState, createReactiveStore } from '@openwebclient/core/store/index';
import {
  AppErrorCodes,
  BusinessRestrictionErrorCodes,
  ClientError,
  ErrorCategories,
  createBusinessRestrictionError,
  createErrorManager,
  getRouteErrorPrefix,
} from '@openwebclient/core/errorManager/index';

describe('ErrorManager', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let store: ReturnType<typeof createReactiveStore>;
  let sut: ReturnType<typeof createErrorManager>;

  beforeEach(() => {
    eventBus = createEventBus();
    store = createReactiveStore({
      initialState: createDefaultClientState(),
      eventBus,
    });
    sut = createErrorManager({ eventBus, store });
  });

  it('separates business restrictions from technical alerts and attaches route prefix', () => {
    const reportedEvents: unknown[] = [];
    const businessEvents: unknown[] = [];
    eventBus.on('error:reported', (ev) => reportedEvents.push(ev));
    eventBus.on('error:business-restriction', (ev) => businessEvents.push(ev));

    const bizErr = createBusinessRestrictionError({
      code: BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED,
      message: 'Too many active streams',
      routePath: '/watch/ep-1',
    });
    const normalizedBiz = sut.report(bizErr);
    assert.ok(normalizedBiz);

    assert.equal(normalizedBiz.code, BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED);
    assert.equal(normalizedBiz.routePrefix, getRouteErrorPrefix('/watch/ep-1'));
    assert.equal(normalizedBiz.shouldAlertTechnicalOps, false);
    assert.equal(businessEvents.length, 1);

    const techErr = Reflect.construct(ClientError, [
      {
        code: AppErrorCodes.PLAY_STREAM_ERROR,
        category: ErrorCategories.NETWORK,
        message: 'Network disconnected',
        recoverable: true,
      },
    ]);
    const normalizedTech = sut.report(techErr);
    assert.ok(normalizedTech);

    assert.equal(normalizedTech.shouldAlertTechnicalOps, true);
    assert.equal(reportedEvents.length, 2);
    const stateAfterReport = store.getState();
    const activeErr = stateAfterReport.activeError;
    assert.ok(activeErr && typeof activeErr === 'object');
    assert.equal(Reflect.get(activeErr, 'code'), AppErrorCodes.PLAY_STREAM_ERROR);

    sut.clear();
    const stateAfterClear = store.getState();
    assert.equal(stateAfterClear.activeError, null);
  });

  it('throws TypeError when creating a business restriction error with an unknown code', () => {
    assert.throws(() => createBusinessRestrictionError({ code: 'UNKNOWN_CODE' }), TypeError);
  });
});
