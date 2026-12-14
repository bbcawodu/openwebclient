import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  checkRepoQualityContract,
  findSystemChromeExecutable,
  verifyLiveDeployment,
} from '@build-once-spa/deploy-cli';

import {
  CLIENT_CLASSES,
  COMPONENT_REGISTRY,
  ERROR_CATEGORIES,
  INPUT_ACTIONS,
  createClientRouter,
  createComputed,
  createDeviceContext,
  createErrorManager,
  createEventBus,
  createFeatureFlags,
  createI18n,
  createInputManager,
  createPlaybackEngine,
  createReactiveStore,
  createSignal,
  createTelemetryPipeline,
  createTrickplayIndex,
  detectTargetPlatform,
  registerAllComponents,
} from '../src/index.js';
import { createLocalEdgeServer } from '../../build-once-spa-platform/tools/local-edge-server/server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

test('framework-agnostic & build-once delegation invariants hold (zero React, zero Vue)', async () => {
  const pkg = JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  assert.equal('react' in allDeps, false);
  assert.equal('vue' in allDeps, false);
  assert.ok('@build-once-spa/runtime-base-path' in allDeps);
  assert.ok('@build-once-spa/vite' in allDeps);
  assert.ok('@build-once-spa/deploy-cli' in allDeps);

  const quality = await checkRepoQualityContract(REPO_ROOT);
  assert.equal(quality.ok, true, JSON.stringify(quality));
});

test('event bus, reactive signals/computed, store, i18n RTL, and error manager work reactively', () => {
  const bus = createEventBus();
  const seen = [];
  const off = bus.on('*', (ev) => seen.push(ev.type));

  const count = createSignal(2);
  const doubled = createComputed([count], (v) => v * 2);
  assert.equal(doubled.get(), 4);
  count.set(5);
  assert.equal(doubled.get(), 10);
  doubled.dispose();

  const store = createReactiveStore({ eventBus: bus });
  store.dispatch('WATCHLIST/TOGGLE', { id: 'm1', title: 'Film 1' });
  assert.equal(store.getState().watchlist.length, 1);
  store.dispatch('WATCHLIST/TOGGLE', { id: 'm1', title: 'Film 1' });
  assert.equal(store.getState().watchlist.length, 0);

  store.dispatch('SETTINGS/UPDATE', { closedCaptions: true });
  assert.equal(store.getState().settings.closedCaptions, true);

  const i18n = createI18n({
    eventBus: bus,
    dictionaries: { 'en-US': { hello: 'Hello {{name}}' } },
  });
  assert.equal(i18n.t('hello', { name: 'Client' }), 'Hello Client');
  assert.equal(i18n.getDirection('ar-SA'), 'rtl');

  const errors = createErrorManager({ eventBus: bus, store });
  const drmErr = errors.report({ code: 'EME_01', message: 'Widevine license failure' });
  assert.equal(drmErr.category, ERROR_CATEGORIES.DRM);
  assert.equal(store.getState().activeError.code, 'EME_01');

  const flags = createFeatureFlags({ defaults: { a: false }, platformOverrides: { a: true } });
  assert.equal(flags.isEnabled('a'), true);

  assert.ok(seen.includes('store:WATCHLIST/TOGGLE'));
  assert.ok(seen.includes('error:reported'));
  off();
});

test('DeviceContext and InputManager achieve parity across Smart TVs, desktop/mobile browsers, and game consoles', () => {
  assert.equal(detectTargetPlatform({ userAgent: 'SMART-TV; Tizen 5.0' }), 'tizen');
  assert.equal(detectTargetPlatform({ userAgent: 'PlayStation 5' }), 'playstation');
  assert.equal(detectTargetPlatform({ userAgent: 'Xbox Series X' }), 'xbox');
  assert.equal(detectTargetPlatform({ userAgent: 'Mozilla/5.0 (Macintosh)' }), 'desktop-web');

  // Smart TV packaged runtime via @build-once-spa/runtime-base-path
  const tizenCtx = createDeviceContext({
    targetId: 'tizen',
    runtimeGlobal: { location: { protocol: 'file:', pathname: '/opt/usr/apps/tv/index.html' } },
  });
  assert.equal(tizenCtx.clientClass, CLIENT_CLASSES.SMART_TV);
  assert.equal(tizenCtx.packagedRuntime, true);
  assert.equal(tizenCtx.playbackProfile.lowMemoryMode, true);

  // Console gamepad & spatial LRUD + focus restoration
  const bus = createEventBus();
  const psCtx = createDeviceContext({ targetId: 'playstation' });
  assert.equal(psCtx.clientClass, CLIENT_CLASSES.CONSOLE);
  assert.equal(psCtx.safeAreaInsetPx, 40);

  const input = createInputManager({ eventBus: bus, deviceContext: psCtx });
  input.registerFocusable('card-1', { x: 0, y: 0 });
  input.registerFocusable('card-2', { x: 200, y: 0 });
  input.registerFocusable('card-3', { x: 200, y: 150 });
  assert.equal(input.getFocusedId(), 'card-1');

  // W3C Gamepad D-pad Right -> moves focus to card-2
  const gamepadRight = {
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === 15 })),
    axes: [0, 0],
  };
  const actions = input.handleGamepadSnapshot(gamepadRight);
  assert.equal(actions[0].action, INPUT_ACTIONS.RIGHT);
  assert.equal(input.getFocusedId(), 'card-2');

  input.saveFocusState('home');
  input.moveSpatial(INPUT_ACTIONS.DOWN);
  assert.equal(input.getFocusedId(), 'card-3');
  input.restoreFocusState('home');
  assert.equal(input.getFocusedId(), 'card-2');

  // Tizen Return keycode (10009) maps to BACK
  const backRes = input.handleKeyEvent({ key: '', keyCode: 10009 });
  assert.equal(backRes.action, INPUT_ACTIONS.BACK);

  // Pointer activity switches modality cleanly for desktop/mobile users
  input.handlePointerActivity();
  assert.equal(input.getMode(), 'pointer');
});

test('PlaybackEngine enforces hardware profiles, skip segments, ad lockouts, trickplay cues, and stream concurrency', () => {
  const bus = createEventBus();
  const vidaaCtx = createDeviceContext({ targetId: 'vidaa' });
  const player = createPlaybackEngine({
    deviceContext: vidaaCtx,
    eventBus: bus,
    maxConcurrentStreams: 2,
  });

  // Hardware profile applied from DeviceContext
  assert.equal(player.getState().hardwareConfig.maxBitrateKbps, 4500);
  assert.equal(player.getState().hardwareConfig.lowMemoryMode, true);

  // Sad path: concurrent stream limit exceeded
  const blocked = player.load({ id: 'ep-1', title: 'Ep 1', durationSec: 120 }, { activeStreams: 3 });
  assert.equal(blocked.status, 'error');

  // Happy path: load with skip segment & up-next
  player.load(
    {
      id: 'ep-1',
      title: 'Ep 1',
      durationSec: 120,
      skipSegments: [{ label: 'Intro', startSec: 10, endSec: 30 }],
    },
    { activeStreams: 1, upNextItem: { id: 'ep-2', title: 'Ep 2' } },
  );
  player.seek(15);
  assert.equal(player.getState().activeSkipSegment?.label, 'Intro');
  player.skipActiveSegment();
  assert.equal(player.getState().positionSec, 30);

  // Ad break locks seek
  player.startAdBreak({ id: 'ad-1', remainingSec: 15 });
  player.seek(80);
  assert.equal(player.getState().positionSec, 30);
  player.endAdBreak();

  // Up-next countdown triggers within final 15s
  player.seek(112);
  assert.equal(player.getState().upNextCountdownSec, 8);

  // Trickplay cue lookup
  const trickplay = createTrickplayIndex([
    { startSec: 0, endSec: 10, spriteUrl: './thumbs/0.jpg' },
    { startSec: 10, endSec: 20, spriteUrl: './thumbs/1.jpg' },
  ]);
  assert.equal(trickplay.getThumbnailAt(14)?.spriteUrl, './thumbs/1.jpg');

  const telemetry = createTelemetryPipeline({ deviceContext: vidaaCtx, eventBus: bus });
  const env = telemetry.track('player:qos', { bitrate: 4500 });
  assert.equal(env.targetId, 'vidaa');
});

test('ClientRouter delegates hosted subpath & packaged file:// routing directly to @build-once-spa/runtime-base-path', () => {
  const hostedRouter = createClientRouter({
    routes: [
      { path: '/', view: 'home' },
      { path: '/items/:id', view: 'details' },
    ],
    runtimeGlobal: {
      location: { protocol: 'https:', pathname: '/previews/pr-142/items/abc', search: '?tab=ep' },
    },
  });
  const current = hostedRouter.resolveCurrent();
  assert.equal(hostedRouter.basePath, '/previews/pr-142');
  assert.equal(current.path, '/items/abc');
  assert.equal(current.params.id, 'abc');
  assert.equal(hostedRouter.resolveAsset('/images/logo.svg'), '/previews/pr-142/images/logo.svg');
  assert.equal(hostedRouter.resolveHref('/watch/abc'), '/previews/pr-142/watch/abc');

  const packagedRouter = createClientRouter({
    routes: [{ path: '/watch/:id', view: 'player' }],
    runtimeGlobal: {
      location: { protocol: 'file:', pathname: '/opt/usr/apps/tv/index.html', hash: '#/watch/42' },
    },
  });
  assert.equal(packagedRouter.packaged, true);
  assert.equal(packagedRouter.resolveCurrent().params.id, '42');
  assert.equal(packagedRouter.resolveAsset('/images/logo.svg'), './images/logo.svg');
  assert.equal(packagedRouter.resolveHref('/settings'), '#/settings');

  // Component registry exposes all 14 unbranded Web Components
  assert.equal(Object.keys(COMPONENT_REGISTRY).length, 14);
  assert.deepEqual(registerAllComponents(null), []);
});

test('built Workbench SPA runs cleanly on local CloudFront+S3 edge simulator with headless Chromium smoke check', async (t) => {
  const distDir = path.join(REPO_ROOT, 'dist');
  const server = createLocalEdgeServer({
    stableDistDir: distDir,
    previewAccessControl: { allowedTokens: ['workbench-qa'] },
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const useBrowser = Boolean(findSystemChromeExecutable());
    const report = await verifyLiveDeployment({
      url: `${baseUrl}/previews/pr-142/`,
      expectedSha: '1111aaaa',
      deepLinkPath: 'items/item-2',
      previewToken: 'workbench-qa',
      browserSmoke: useBrowser
        ? {
            engine: 'chrome',
            expectSelector: '#diagnostics',
            expectText: '/previews/pr-142',
            settleMs: 500,
          }
        : false,
    });
    assert.equal(report.ok, true, JSON.stringify(report.checks, null, 2));
    if (!useBrowser) {
      t.diagnostic('Chrome binary unavailable; HTTP smoke checks verified.');
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
