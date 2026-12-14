import assert from 'node:assert/strict';
import test from 'node:test';
import { createEventBus } from '../../eventBus.js';
import { createPluginRegistry } from '../../pluginRegistry.js';
import {
  BusinessRestrictionErrorCodes,
  ClientError,
  ERROR_CATEGORIES,
  ErrorCodesService,
  ErrorPrefixes,
  createBusinessRestrictionError,
  createErrorManager,
  getRouteErrorPrefix,
} from '../index.js';
import { mockClientErrorInput } from '../__fixtures__/error.fixtures.js';

test('ErrorManager separates business restrictions from technical alerts and attaches route prefix', () => {
  const bus = createEventBus();
  const seen = [];
  bus.on('error:business-restriction', (err) => seen.push(err));

  const sut = createErrorManager({
    eventBus: bus,
    getCurrentRoute: () => '/watch/ep-101',
  });

  const restriction = createBusinessRestrictionError({
    code: BusinessRestrictionErrorCodes.PREMIUM_REQUIRED,
    message: 'Upgrade required for this episode',
    routePath: '/watch/ep-101',
  });

  const classified = sut.report(restriction);
  assert.equal(classified.isBusinessRestriction, true);
  assert.equal(classified.shouldAlertTechnicalOps, false);
  assert.equal(classified.routePrefix, ErrorPrefixes.PLAYER);
  assert.equal(classified.retryable, false);
  assert.equal(seen.length, 1);

  const techError = sut.report(new ClientError(mockClientErrorInput()));
  assert.equal(techError.isBusinessRestriction, false);
  assert.equal(techError.shouldAlertTechnicalOps, true);
  assert.equal(techError.serviceCode, ErrorCodesService.PLAYER_SERVICE);
  assert.equal(techError.category, ERROR_CATEGORIES.PLAYBACK);
  assert.equal(techError.retryable, true);
  assert.equal(getRouteErrorPrefix('/detail/item-9'), ErrorPrefixes.CONTENT_DETAILS);
});

test('createBusinessRestrictionError throws TypeError on unknown code', () => {
  assert.throws(
    () => createBusinessRestrictionError({ code: 'NOT-VALID' }),
    TypeError,
  );
});

test('createPluginRegistry validates descriptors and invokes symmetric destroy handlers', () => {
  const bus = createEventBus();
  const sut = createPluginRegistry({ eventBus: bus });
  let installed = false;
  let destroyed = false;

  assert.throws(() => sut.register(null), TypeError);
  assert.throws(() => sut.register({ name: '' }), TypeError);
  assert.throws(() => sut.register({ name: 'bad' }), TypeError);

  sut.register({
    name: 'sample-plugin',
    install() {
      installed = true;
    },
    destroy() {
      destroyed = true;
    },
  });

  assert.equal(installed, true);
  assert.equal(sut.has('sample-plugin'), true);
  assert.deepEqual(sut.list(), ['sample-plugin']);

  sut.destroyAll();
  assert.equal(destroyed, true);
  assert.deepEqual(sut.list(), []);
});
