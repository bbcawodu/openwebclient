import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  checkRepoQualityContract,
  findSystemChromeExecutable,
  verifyLiveDeployment,
} from '@build-once-spa/deploy-cli';

import {
  COMPONENT_REGISTRY,
  createClientRouter,
  registerAllComponents,
} from '../dist-lib/index.js';
import { createLocalEdgeServer } from './localEdgeServer.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

describe('Workbench & Build-Once Component Integration Suite', () => {
  it('framework-agnostic & build-once delegation invariants hold (zero React, zero Vue, 60 Web Components)', async () => {
  const pkg = JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const runtimeDeps = pkg.dependencies || {};
  const devDeps = pkg.devDependencies || {};
  const allDeps = { ...runtimeDeps, ...devDeps };
  assert.equal('react' in allDeps, false);
  assert.equal('vue' in allDeps, false);
  // Industry-standard dependency hygiene: only runtime packages in dependencies; build/CI/publish tools in devDependencies
  assert.ok('@build-once-spa/runtime-base-path' in runtimeDeps);
  assert.equal('@build-once-spa/vite' in runtimeDeps, false);
  assert.equal('@build-once-spa/deploy-cli' in runtimeDeps, false);
  assert.equal('@build-once-spa/npm-publisher' in runtimeDeps, false);
  assert.ok('@build-once-spa/vite' in devDeps);
  assert.ok('@build-once-spa/deploy-cli' in devDeps);
  assert.ok('@build-once-spa/npm-publisher' in devDeps);
  assert.ok('./legacy' in (pkg.exports || {}));

  const quality = await checkRepoQualityContract(REPO_ROOT);
  assert.equal(quality.ok, true, JSON.stringify(quality));

  // All 66 framework-agnostic Web Components registered in COMPONENT_REGISTRY
  assert.equal(Object.keys(COMPONENT_REGISTRY).length, 66);
  assert.ok('sbc-layout-inspector' in COMPONENT_REGISTRY);
  assert.ok('sbc-sdui-page' in COMPONENT_REGISTRY);
  assert.ok('sbc-cold-start-banner' in COMPONENT_REGISTRY);
  assert.ok('sbc-before-after-card' in COMPONENT_REGISTRY);
  assert.ok('sbc-audit-trace-panel' in COMPONENT_REGISTRY);
  assert.ok('sbc-source-launcher' in COMPONENT_REGISTRY);
  assert.ok('sbc-book-reader' in COMPONENT_REGISTRY);
  assert.ok('sbc-photo-viewer' in COMPONENT_REGISTRY);
  assert.ok('sbc-music-hub' in COMPONENT_REGISTRY);
  assert.ok('sbc-server-admin-console' in COMPONENT_REGISTRY);
  assert.ok('sbc-setup-wizard' in COMPONENT_REGISTRY);
  assert.ok('sbc-server-switcher' in COMPONENT_REGISTRY);
  assert.ok('sbc-metadata-editor' in COMPONENT_REGISTRY);
  assert.ok('sbc-account-migration' in COMPONENT_REGISTRY);
  assert.ok('sbc-release-calendar' in COMPONENT_REGISTRY);
  assert.ok('sbc-catalog-filter-bar' in COMPONENT_REGISTRY);
  assert.ok('sbc-custom-lists' in COMPONENT_REGISTRY);
  assert.ok('sbc-community-panel' in COMPONENT_REGISTRY);
  assert.ok('sbc-trailer-preview' in COMPONENT_REGISTRY);
  assert.deepEqual(registerAllComponents(null), []);
});

  it('ClientRouter delegates hosted subpath & packaged file:// routing directly to @build-once-spa/runtime-base-path', () => {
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
});

  it('built Workbench SPA runs cleanly on local CloudFront+S3 edge simulator with headless Chromium smoke check', async (t) => {
  const distDir = path.join(REPO_ROOT, 'dist');
  const distHtml = await fs.readFile(path.join(distDir, 'index.html'), 'utf8');
  const hashedMatch = /assets\/workbench-app\.([a-f0-9]{8})\.js/.exec(distHtml);
  assert.ok(hashedMatch?.[0], 'Expected dist/index.html to reference content-hashed assets/workbench-app.<hash>.js');
  await fs.access(path.join(distDir, hashedMatch[0]));
  assert.equal(distHtml.includes('<select'), false, 'Workbench top bar must not contain native <select> traps');
  assert.ok(distHtml.includes('<sbc-devtools-overlay'), 'Workbench must mount blended <sbc-devtools-overlay>');
  assert.ok(distHtml.includes('<sbc-source-launcher'), 'Workbench must mount dedicated Open Media <sbc-source-launcher>');
  const server = createLocalEdgeServer({
    stableRoot: distDir,
    previewAccessControl: { allowedTokens: ['workbench-qa'] },
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const useBrowser = Boolean(findSystemChromeExecutable());
    const report = await verifyLiveDeployment({
      url: `${baseUrl}/previews/pr-142/`,
      expectedSha: (process.env.GITHUB_SHA || '1111aaaa').slice(0, 8),
      deepLinkPath: 'items/item-2',
      previewToken: 'workbench-qa',
      browserSmoke: useBrowser
        ? {
            engine: 'chrome',
            expectSelector: '#diagnostics',
            expectText: 'OpenClient Component Workbench',
            settleMs: 500,
          }
        : false,
    });
    assert.equal(report.ok, true, JSON.stringify(report.checks, null, 2));
    if (!useBrowser) {
      t.diagnostic('Chrome binary unavailable; HTTP smoke checks verified.');
    } else {
      const chromeBin = findSystemChromeExecutable()!;
      const chrome = spawn(
        chromeBin,
        ['--headless=new', '--no-sandbox', '--disable-gpu', '--window-size=1440,900', '--remote-debugging-port=0', 'about:blank'],
        { stdio: ['ignore', 'ignore', 'pipe'] },
      );
      try {
        const wsUrl = await new Promise<string>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Timed out waiting for Chrome DevTools URL')), 8000);
          let stderr = '';
          chrome.stderr.on('data', (chunk: Buffer) => {
            stderr += chunk.toString();
            const m = /DevTools listening on (ws:\/\/\S+)/.exec(stderr);
            if (m?.[1]) {
              clearTimeout(timer);
              resolve(m[1]);
            }
          });
          chrome.once('exit', (code) => {
            clearTimeout(timer);
            reject(new Error(`Chrome exited early (${code}): ${stderr}`));
          });
        });

        const listRes = await fetch(wsUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*$/, '/json/list'));
        const targets = (await listRes.json()) as Array<{ type?: string; webSocketDebuggerUrl?: string }>;
        const pageWsUrl = targets.find((x) => x.type === 'page')?.webSocketDebuggerUrl;
        assert.ok(pageWsUrl, 'Expected a debuggable headless Chromium page target');

        const ws = new WebSocket(pageWsUrl);
        await new Promise<void>((resolve, reject) => {
          ws.addEventListener('open', () => resolve(), { once: true });
          ws.addEventListener('error', (e) => reject(e), { once: true });
        });

        let seq = 0;
        const sendCdp = (method: string, params: Record<string, unknown> = {}) =>
          new Promise<Record<string, unknown>>((resolve, reject) => {
            const id = ++seq;
            const onMsg = (ev: MessageEvent) => {
              const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message?: string } };
              if (msg.id !== id) return;
              ws.removeEventListener('message', onMsg);
              if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
              else resolve(msg.result ?? {});
            };
            ws.addEventListener('message', onMsg);
            ws.send(JSON.stringify({ id, method, params }));
          });

        const evalJs = async (expression: string) => {
          const res = await sendCdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
          return (res.result as { value?: unknown } | undefined)?.value;
        };

        await sendCdp('Page.enable');
        await sendCdp('Page.navigate', { url: `${baseUrl}/previews/pr-142/?preview_token=workbench-qa` });
        await new Promise((r) => setTimeout(r, 1100));

        const ux = (await evalJs(`(async () => {
          const dt = document.getElementById('devtools-overlay');
          const trigger = dt?.shadowRoot?.querySelector('button[data-action="toggle"]');
          trigger?.click();
          await new Promise((r) => setTimeout(r, 120));
          const drawer = dt?.shadowRoot?.querySelector('.drawer');
          const drawerHeight = drawer ? Math.round(drawer.getBoundingClientRect().height) : 0;
          const gwBtn = dt?.shadowRoot?.querySelector('button[data-theme="golden-wind"]');
          gwBtn?.click();
          await new Promise((r) => setTimeout(r, 120));
          const appliedTheme = document.documentElement.getAttribute('data-sbc-theme');
          dt?.shadowRoot?.querySelector('button.close-btn')?.click();
          await new Promise((r) => setTimeout(r, 80));

          const nav = document.getElementById('nav');
          const liveBtn = nav?.shadowRoot?.querySelector('button[data-path="/live-tv"]');
          liveBtn?.click();
          await new Promise((r) => setTimeout(r, 150));
          const guide = document.getElementById('live-tv-guide');
          const tuneBtn = guide?.shadowRoot?.querySelector('button[data-action="tune"]');
          tuneBtn?.click();
          await new Promise((r) => setTimeout(r, 200));

          const player = document.getElementById('player');
          const selSub = player?.shadowRoot?.querySelector('#sel-sub');
          if (selSub) {
            selSub.value = 'en-US';
            selSub.dispatchEvent(new Event('change', { bubbles: true }));
          }
          await new Promise((r) => setTimeout(r, 120));
          const caption = player?.shadowRoot?.querySelector('#caption');
          return {
            drawerHeight,
            appliedTheme,
            captionDisplay: caption ? getComputedStyle(caption).display : 'none',
            captionText: caption?.textContent?.trim() || '',
          };
        })()`)) as { drawerHeight: number; appliedTheme: string; captionDisplay: string; captionText: string };

        ws.close();
        assert.ok(ux.drawerHeight >= 400, `DevTools drawer must not be clipped by nav backdrop-filter (got ${ux.drawerHeight}px)`);
        assert.equal(ux.appliedTheme, 'golden-wind', 'Clicking Golden Wind in DevTools must apply golden-wind theme');
        assert.equal(ux.captionDisplay, 'block', 'Enabling CC on Live TV must display visible caption overlay');
        assert.ok(ux.captionText.length > 0, 'Live TV caption overlay must contain non-empty text');
      } finally {
        chrome.kill('SIGKILL');
      }
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

});
