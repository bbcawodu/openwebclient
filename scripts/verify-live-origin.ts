#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { connectCdp, getFreePort, sleep } from './cdpClient.ts';
import { runContainmentAudit, type ViewportContainmentReport } from './containmentAudit.ts';

/** CLI configuration for live deployed origin verification. */
export interface LiveOriginCheckConfig {
  readonly url: string;
  readonly expectedSha: string;
  readonly attempts: number;
  readonly intervalMs: number;
}

/** DOM hydration and box-containment snapshot collected from the live workbench via CDP. */
export interface LiveDomSnapshot {
  readonly title: string;
  readonly hasSideNav: boolean;
  readonly navHtml: number;
  readonly mainLen: number;
  readonly containment?: ReadonlyArray<ViewportContainmentReport>;
}

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter((p): p is string => Boolean(p));

const DOM_HYDRATION_EXPR = `(() => {
  const nav = document.querySelector('sbc-side-nav');
  const navHtml = nav && nav.shadowRoot ? nav.shadowRoot.innerHTML.length : 0;
  const mainLen = (document.querySelector('main')?.innerText || '').trim().length;
  return { title: document.title, hasSideNav: Boolean(nav), navHtml, mainLen };
})()`;

function parseArgs(argv: readonly string[]): LiveOriginCheckConfig {
  const get = (flag: string, fallback: string): string => {
    const idx = argv.indexOf(flag);
    return idx >= 0 && argv[idx + 1] ? argv[idx + 1]! : fallback;
  };

  return {
    url: get('--url', 'https://openwebclient.github.io/openwebclient').replace(/\/+$/, ''),
    expectedSha: get('--expected-sha', process.env.EXPECTED_SHA ?? ''),
    attempts: Number(get('--attempts', '12')) || 12,
    intervalMs: Number(get('--interval-ms', '5000')) || 5000,
  };
}

async function pollVersionManifest(cfg: LiveOriginCheckConfig): Promise<string> {
  let observed = '';

  for (let i = 1; i <= cfg.attempts; i += 1) {
    try {
      const res = await fetch(`${cfg.url}/version.json?cb=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { commitSha?: string };
        observed = data.commitSha ?? '';
        if (!cfg.expectedSha || observed === cfg.expectedSha) return observed;
      }
    } catch {
      observed = 'fetch-retry';
    }

    if (i < cfg.attempts) await sleep(cfg.intervalMs);
  }

  throw new Error(`version.json SHA mismatch after ${cfg.attempts} attempts: expected=${cfg.expectedSha}, observed=${observed}`);
}

async function runBrowserCheck(baseUrl: string): Promise<LiveDomSnapshot> {
  const chromeBin = CHROME_CANDIDATES.find((bin) => fs.existsSync(bin));
  if (!chromeBin) throw new Error('Headless Chromium/Chrome binary not found.');

  const port = await getFreePort();
  const userDataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'owc-live-cdp-'));
  const chrome = spawn(chromeBin, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, 'about:blank',
  ], { stdio: 'ignore' });

  const consoleErrors: string[] = [];
  const exceptions: string[] = [];
  const httpFailures: Array<{ url: string; status: number }> = [];

  try {
    const cdp = await connectCdp(port);
    await Promise.all([cdp.send('Page.enable'), cdp.send('Runtime.enable'), cdp.send('Log.enable'), cdp.send('Network.enable')]);

    cdp.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') consoleErrors.push(JSON.stringify(p.args ?? [])); });
    cdp.on('Log.entryAdded', (p) => {
      const entry = p.entry as { level?: string; text?: string } | undefined;
      if (entry?.level === 'error') consoleErrors.push(entry.text ?? 'Log error');
    });
    cdp.on('Runtime.exceptionThrown', (p) => { exceptions.push(JSON.stringify(p.exceptionDetails ?? 'Uncaught exception')); });
    cdp.on('Network.responseReceived', (p) => {
      const res = p.response as { status?: number; url?: string } | undefined;
      if (typeof res?.status === 'number' && res.status >= 400) httpFailures.push({ url: res.url ?? '', status: res.status });
    });

    await cdp.send('Page.navigate', { url: `${baseUrl}/` });
    let dom: LiveDomSnapshot | null = null;

    for (let i = 0; i < 40; i += 1) {
      const evalRes = await cdp.send('Runtime.evaluate', { returnByValue: true, expression: DOM_HYDRATION_EXPR });
      dom = ((evalRes.result as { value?: LiveDomSnapshot } | undefined)?.value) ?? null;
      if (dom?.hasSideNav && dom.navHtml > 100 && dom.mainLen > 0) break;
      await sleep(250);
    }

    await sleep(750);

    if (!dom?.hasSideNav || dom.navHtml <= 100 || dom.mainLen <= 0) {
      cdp.close();
      throw new Error(`Workbench DOM failed to hydrate: ${JSON.stringify(dom)}`);
    }

    const containment = await runContainmentAudit(cdp);
    cdp.close();

    const boxFailures = containment.flatMap((r) => r.violations.map((v) => ({ viewport: r.viewport, ...v })));
    if (consoleErrors.length > 0 || exceptions.length > 0 || httpFailures.length > 0 || boxFailures.length > 0) {
      throw new Error(JSON.stringify({ consoleErrors, exceptions, httpFailures, boxFailures }, null, 2));
    }

    return { ...dom, containment };
  } finally {
    chrome.kill('SIGKILL');
    await fsp.rm(userDataDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

async function main(): Promise<void> {
  const cfg = parseArgs(process.argv.slice(2));
  const commitSha = await pollVersionManifest(cfg);
  const dom = await runBrowserCheck(cfg.url);

  console.log(JSON.stringify({ ok: true, url: cfg.url, commitSha, dom, consoleErrors: 0, exceptions: 0, httpFailures: 0 }, null, 2));
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
