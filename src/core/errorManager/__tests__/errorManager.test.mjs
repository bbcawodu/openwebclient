import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '../../../../dist-lib/core/eventBus.js';
import { createDefaultClientState, createReactiveStore } from '../../../../dist-lib/core/store/index.js';
import {
  AppErrorCodes,
  BusinessRestrictionErrorCodes,
  ClientError,
  ErrorCategories,
  createBusinessRestrictionError,
  createErrorManager,
  getRouteErrorPrefix,
} from '../../../../dist-lib/core/errorManager/index.js';

describe('ErrorManager', () => {
  let eventBus;
  let store;
  let sut;

  beforeEach(() => {
    eventBus = createEventBus();
    store = createReactiveStore({
      initialState: createDefaultClientState(),
      eventBus,
    });
    sut = createErrorManager({ eventBus, store });
  });

  it('separates business restrictions from technical alerts and attaches route prefix', () => {
    const reportedEvents = [];
    const businessEvents = [];
    eventBus.on('error:reported', (ev) => reportedEvents.push(ev));
    eventBus.on('error:business-restriction', (ev) => businessEvents.push(ev));

    const bizErr = createBusinessRestrictionError({
      code: BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED,
      message: 'Too many active streams',
      routePath: '/watch/ep-1',
    });
    const normalizedBiz = sut.report(bizErr);

    assert.equal(normalizedBiz.code, BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED);
    assert.equal(normalizedBiz.routePrefix, getRouteErrorPrefix('/watch/ep-1'));
    assert.equal(normalizedBiz.shouldAlertTechnicalOps, false);
    assert.equal(businessEvents.length, 1);

    const techErr = new ClientError({
      code: AppErrorCodes.PLAY_STREAM_ERROR,
      category: ErrorCategories.NETWORK,
      message: 'Network disconnected',
      recoverable: true,
    });
    const normalizedTech = sut.report(techErr);

    assert.equal(normalizedTech.shouldAlertTechnicalOps, true);
    assert.equal(reportedEvents.length, 2);
    assert.equal(store.getState().activeError.code, AppErrorCodes.PLAY_STREAM_ERROR);

    sut.clear();
    assert.equal(store.getState().activeError, null);
  });

  it('throws TypeError when creating a business restriction error with an unknown code', () => {
    assert.throws(() => createBusinessRestrictionError({ code: 'UNKNOWN_CODE' }), TypeError);
  });
});
