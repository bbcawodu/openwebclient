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

  // All 67 framework-agnostic Web Components registered in COMPONENT_REGISTRY
  assert.equal(Object.keys(COMPONENT_REGISTRY).length, 67);
  assert.ok('sbc-slider' in COMPONENT_REGISTRY);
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
          const themeBtn = document.getElementById('theme-toggle');
          const initialTheme = document.documentElement.getAttribute('data-theme');
          const initialBg = getComputedStyle(document.body).backgroundColor;
          themeBtn?.click();
          await new Promise((r) => setTimeout(r, 80));
          const toggledTheme = document.documentElement.getAttribute('data-theme');
          const toggledBg = getComputedStyle(document.body).backgroundColor;
          const toggledPressed = themeBtn?.getAttribute('aria-pressed');
          themeBtn?.click();
          await new Promise((r) => setTimeout(r, 80));
          const restoredTheme = document.documentElement.getAttribute('data-theme');
          const restoredBg = getComputedStyle(document.body).backgroundColor;

          const insp = document.getElementById('layout-inspector');
          insp?.shadowRoot?.querySelector('button[data-action="toggle"]')?.click();
          await new Promise((r) => setTimeout(r, 80));
          const sliderBefore = insp?.shadowRoot?.querySelector('input[data-control="scale"]');
          const sliderModes = [];
          for (const val of ['0.1', '0.5', '0.95']) {
            if (sliderBefore) {
              sliderBefore.value = val;
              sliderBefore.dispatchEvent(new Event('input', { bubbles: true }));
            }
            sliderModes.push(insp?.shadowRoot?.querySelector('[data-readout="mode"]')?.textContent || '');
          }
          const sliderAfter = insp?.shadowRoot?.querySelector('input[data-control="scale"]');
          const sliderPreserved = Boolean(sliderBefore && sliderBefore === sliderAfter);
          insp?.shadowRoot?.querySelector('button[data-action="close"]')?.click();
          await new Promise((r) => setTimeout(r, 80));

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
            initialTheme,
            initialBg,
            toggledTheme,
            toggledBg,
            toggledPressed,
            restoredTheme,
            restoredBg,
            sliderPreserved,
            sliderModes,
            drawerHeight,
            appliedTheme,
            captionDisplay: caption ? getComputedStyle(caption).display : 'none',
            captionText: caption?.textContent?.trim() || '',
          };
        })()`)) as {
          initialTheme: string | null;
          initialBg: string;
          toggledTheme: string | null;
          toggledBg: string;
          toggledPressed: string | null;
          restoredTheme: string | null;
          restoredBg: string;
          sliderPreserved: boolean;
          sliderModes: string[];
          drawerHeight: number;
          appliedTheme: string;
          captionDisplay: string;
          captionText: string;
        };

        ws.close();
        assert.ok(ux.initialTheme === 'dark' || ux.initialTheme === 'light', `Initial display theme must be dark or light (got ${ux.initialTheme})`);
        const expectedToggled = ux.initialTheme === 'dark' ? 'light' : 'dark';
        assert.equal(ux.toggledTheme, expectedToggled, 'Clicking #theme-toggle must flip data-theme between dark and light');
        assert.equal(ux.toggledPressed, expectedToggled === 'light' ? 'true' : 'false', 'Theme toggle aria-pressed must mirror light mode state');
        assert.equal(
          ux.toggledBg,
          expectedToggled === 'light' ? 'rgb(248, 250, 252)' : 'rgb(11, 12, 16)',
          'Toggling theme must update document.body background color cleanly',
        );
        assert.equal(
          ux.initialBg,
          ux.initialTheme === 'light' ? 'rgb(248, 250, 252)' : 'rgb(11, 12, 16)',
          'Initial theme must paint matching document.body background color',
        );
        assert.notEqual(ux.toggledBg, ux.initialBg, 'Light and dark themes must produce distinct body backgrounds');
        assert.equal(ux.restoredTheme, ux.initialTheme, 'Second click on #theme-toggle must restore initial data-theme');
        assert.equal(ux.restoredBg, ux.initialBg, 'Restoring theme must restore initial body background');
        assert.equal(ux.sliderPreserved, true, 'Layout Inspector scale slider DOM node must NOT be destroyed during sequential input drags');
        assert.deepEqual(ux.sliderModes, ['mobile-compact', 'desktop-standard', 'desktop-wide'], 'Sequential scale drags must live-update layout mode readouts');
        assert.ok(ux.drawerHeight >= 400, `DevTools drawer must not be clipped by nav backdrop-filter (got ${ux.drawerHeight}px)`);
        assert.equal(ux.appliedTheme, 'golden-wind', 'Clicking Golden Wind in DevTools must apply golden-wind theme');
        assert.equal(ux.captionDisplay, 'block', 'Enabling CC on Live TV must display visible caption overlay');
        assert.ok(ux.captionText.length > 0, 'Live TV caption overlay must contain non-empty text');

        // Mobile 390x844 zero-overlap assertion: .devtools-dock must sit cleanly above bottom-bar nav
        // with zero collision against Home hero Preview pill, Player <h1> heading, player viewport, or bottom nav
        const wsMobile = new WebSocket(pageWsUrl);
        await new Promise<void>((resolve, reject) => {
          wsMobile.addEventListener('open', () => resolve(), { once: true });
          wsMobile.addEventListener('error', (e) => reject(e), { once: true });
        });

        let mobileSeq = 0;
        const sendMobileCdp = (method: string, params: Record<string, unknown> = {}) =>
          new Promise<Record<string, unknown>>((resolve, reject) => {
            const id = ++mobileSeq;
            const onMsg = (ev: MessageEvent) => {
              const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message?: string } };
              if (msg.id !== id) return;
              wsMobile.removeEventListener('message', onMsg);
              if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
              else resolve(msg.result ?? {});
            };
            wsMobile.addEventListener('message', onMsg);
            wsMobile.send(JSON.stringify({ id, method, params }));
          });

        const evalMobile = async <T>(expression: string): Promise<T> => {
          const res = await sendMobileCdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
          return (res.result as { value?: T } | undefined)?.value as T;
        };

        await sendMobileCdp('Emulation.setDeviceMetricsOverride', {
          width: 390,
          height: 844,
          deviceScaleFactor: 2,
          mobile: true,
        });
        await sendMobileCdp('Page.navigate', { url: `${baseUrl}/` });
        await new Promise((r) => setTimeout(r, 900));

        const rectHelper = `const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height }; }; const hits = (a, b) => Boolean(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);`;

        const mobileHome = await evalMobile<{
          scrollWidth: number;
          innerWidth: number;
          navChrome: string | null;
          dock: { top: number; bottom: number; left: number; right: number; width: number; height: number } | null;
          themeToggle: { width: number; height: number; ariaLabel: string | null } | null;
          initialMobileTheme: string | null;
          toggledMobileTheme: string | null;
          toggledScrollWidth: number;
          bottomNav: { top: number; bottom: number } | null;
          previewPill: { top: number; bottom: number } | null;
          inspectorTrigger: { width: number; height: number; ariaLabel: string | null; labelDisplay: string } | null;
          overlapsBottomNav: boolean;
          overlapsPreviewPill: boolean;
        }>(`(() => {
          ${rectHelper}
          const dock = r(document.querySelector('.devtools-dock'));
          const themeBtn = document.getElementById('theme-toggle');
          const themeRect = r(themeBtn);
          const initialMobileTheme = document.documentElement.getAttribute('data-theme');
          themeBtn?.click();
          const toggledMobileTheme = document.documentElement.getAttribute('data-theme');
          const toggledScrollWidth = document.documentElement.scrollWidth;
          themeBtn?.click();
          const nav = document.getElementById('nav');
          const bottomNav = r(nav?.shadowRoot?.querySelector('nav'));
          const hero = document.getElementById('hero');
          const previewPill = r(hero?.shadowRoot?.querySelector('button[data-preview-toggle]'));
          const insp = document.getElementById('layout-inspector');
          const trig = insp?.shadowRoot?.querySelector('button[data-action="toggle"]');
          const lbl = trig?.querySelector('.trigger-label');
          const trigRect = r(trig);
          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            navChrome: document.querySelector('.shell')?.getAttribute('data-nav-chrome') ?? null,
            dock,
            themeToggle: themeRect ? { width: themeRect.width, height: themeRect.height, ariaLabel: themeBtn?.getAttribute('aria-label') ?? null } : null,
            initialMobileTheme,
            toggledMobileTheme,
            toggledScrollWidth,
            bottomNav,
            previewPill,
            inspectorTrigger: trigRect ? { width: trigRect.width, height: trigRect.height, ariaLabel: trig?.getAttribute('aria-label') ?? null, labelDisplay: lbl ? getComputedStyle(lbl).display : 'none' } : null,
            overlapsBottomNav: hits(dock, bottomNav),
            overlapsPreviewPill: hits(dock, previewPill),
          };
        })()`);

        await sendMobileCdp('Page.navigate', { url: `${baseUrl}/items/feature-001` });
        await new Promise((r) => setTimeout(r, 900));

        const mobilePlayer = await evalMobile<{
          scrollWidth: number;
          innerWidth: number;
          headingText: string;
          dock: { top: number; bottom: number } | null;
          heading: { top: number; bottom: number } | null;
          player: { top: number; bottom: number } | null;
          bottomNav: { top: number; bottom: number } | null;
          overlapsHeading: boolean;
          overlapsPlayer: boolean;
          overlapsBottomNav: boolean;
        }>(`(() => {
          ${rectHelper}
          const dock = r(document.querySelector('.devtools-dock'));
          const h1El = document.getElementById('player-heading');
          const heading = r(h1El);
          const player = r(document.getElementById('player'));
          const bottomNav = r(document.getElementById('nav')?.shadowRoot?.querySelector('nav'));
          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            headingText: h1El?.textContent?.trim() || '',
            dock,
            heading,
            player,
            bottomNav,
            overlapsHeading: hits(dock, heading),
            overlapsPlayer: hits(dock, player),
            overlapsBottomNav: hits(dock, bottomNav),
          };
        })()`);

        wsMobile.close();

        assert.equal(mobileHome.navChrome, 'bottom-bar', 'Mobile 390x844 must resolve bottom-bar navChrome');
        assert.ok(mobileHome.scrollWidth <= mobileHome.innerWidth, `Mobile Home must have 0px overflow (${mobileHome.scrollWidth} > ${mobileHome.innerWidth})`);
        assert.ok(mobileHome.dock && mobileHome.bottomNav, 'Mobile Home must render .devtools-dock and bottom nav');
        assert.ok(mobileHome.dock.bottom <= mobileHome.bottomNav.top, `Mobile .devtools-dock (${mobileHome.dock.bottom}) must sit cleanly above bottom nav (${mobileHome.bottomNav.top})`);
        assert.equal(mobileHome.overlapsBottomNav, false, 'Mobile .devtools-dock must not overlap bottom nav on Home');
        assert.ok(mobileHome.previewPill, 'Mobile Home hero must render Preview toggle pill');
        assert.equal(mobileHome.overlapsPreviewPill, false, 'Mobile .devtools-dock must not overlap Hero Preview pill');
        assert.ok(mobileHome.themeToggle && mobileHome.themeToggle.width >= 36 && mobileHome.themeToggle.height >= 36, 'Mobile #theme-toggle must keep >= 36px touch target');
        assert.equal(mobileHome.themeToggle?.ariaLabel, 'Toggle light and dark theme');
        assert.equal(
          mobileHome.toggledMobileTheme,
          mobileHome.initialMobileTheme === 'dark' ? 'light' : 'dark',
          'Mobile #theme-toggle click must flip display theme cleanly',
        );
        assert.ok(mobileHome.toggledScrollWidth <= mobileHome.innerWidth, `Mobile toggled theme must have 0px overflow (${mobileHome.toggledScrollWidth} > ${mobileHome.innerWidth})`);
        assert.ok(mobileHome.inspectorTrigger && mobileHome.inspectorTrigger.width >= 36 && mobileHome.inspectorTrigger.height >= 36, 'Mobile Inspect Layout button must keep >= 36px touch target');
        assert.equal(mobileHome.inspectorTrigger?.labelDisplay, 'none', 'Mobile < 480px must collapse verbose Inspect Layout text label to crisp icon button');
        assert.equal(mobileHome.inspectorTrigger?.ariaLabel, 'Inspect Layout');

        assert.ok(mobilePlayer.scrollWidth <= mobilePlayer.innerWidth, `Mobile Player must have 0px overflow (${mobilePlayer.scrollWidth} > ${mobilePlayer.innerWidth})`);
        assert.ok(mobilePlayer.heading && mobilePlayer.headingText.length > 0, 'Mobile Player route must render visible <h1> heading');
        assert.ok(mobilePlayer.dock && mobilePlayer.bottomNav && mobilePlayer.player, 'Mobile Player must render dock, player, and bottom nav');
        assert.equal(mobilePlayer.overlapsHeading, false, 'Mobile .devtools-dock must not overlap Player <h1> heading');
        assert.equal(mobilePlayer.overlapsPlayer, false, 'Mobile .devtools-dock must not overlap <sbc-video-player>');
        assert.equal(mobilePlayer.overlapsBottomNav, false, 'Mobile .devtools-dock must not overlap bottom nav on Player');
        assert.ok(mobilePlayer.dock.bottom <= mobilePlayer.bottomNav.top, `Mobile Player .devtools-dock (${mobilePlayer.dock.bottom}) must sit above bottom nav (${mobilePlayer.bottomNav.top})`);
      } finally {
        chrome.kill('SIGKILL');
      }
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

});
