#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseArgs(argv) {
  const get = (flag, fallback) => {
    const idx = argv.indexOf(flag);
    return idx >= 0 && argv[idx + 1] ? argv[idx + 1] : fallback;
  };

  return {
    url: get('--url', 'https://openwebclient.github.io/openwebclient').replace(/\/+$/, ''),
    expectedSha: get('--expected-sha', process.env.EXPECTED_SHA || ''),
    attempts: Number(get('--attempts', '12')) || 12,
    intervalMs: Number(get('--interval-ms', '5000')) || 5000,
  };
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

async function pollVersionManifest(baseUrl, expectedSha, attempts, intervalMs) {
  let lastObserved = null;

  for (let i = 1; i <= attempts; i += 1) {
    try {
      const res = await fetch(`${baseUrl}/version.json?cb=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        lastObserved = data?.commitSha ?? null;
        if (!expectedSha || lastObserved === expectedSha) return data;
      }
    } catch {
      /* retry until deployment propagates */
    }

    if (i < attempts) await sleep(intervalMs);
  }

  throw new Error(
    `version.json SHA mismatch after ${attempts} attempts: expected=${expectedSha}, observed=${String(lastObserved)}`,
  );
}

async function connectCdp(port) {
  let wsUrl = '';
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {
      /* waiting for DevTools socket */
    }
    await sleep(250);
  }

  if (!wsUrl) throw new Error('Timed out waiting for headless Chromium CDP endpoint.');

  const ws = new WebSocket(wsUrl);
  const pending = new Map();
  const listeners = new Map();
  let seq = 0;

  await new Promise((resolve, reject) => {
    ws.addEventListener('open', () => resolve(), { once: true });
    ws.addEventListener('error', (err) => reject(err), { once: true });
  });

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(String(event.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
      else resolve(msg.result);
      return;
    }

    for (const fn of listeners.get(msg.method) ?? []) fn(msg.params ?? {});
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  const on = (method, fn) => {
    const list = listeners.get(method) ?? [];
    list.push(fn);
    listeners.set(method, list);
  };

  return { send, on, close: () => ws.close() };
}

async function runBrowserCheck(baseUrl) {
  const chromeBin = CHROME_CANDIDATES.find((bin) => fs.existsSync(bin));
  if (!chromeBin) throw new Error('Headless Chromium/Chrome binary not found.');

  const port = await getFreePort();
  const userDataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'owc-live-cdp-'));
  const chrome = spawn(chromeBin, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, 'about:blank',
  ], { stdio: 'ignore' });

  const consoleErrors = [];
  const exceptions = [];
  const httpFailures = [];

  try {
    const cdp = await connectCdp(port);
    await Promise.all([cdp.send('Page.enable'), cdp.send('Runtime.enable'), cdp.send('Log.enable'), cdp.send('Network.enable')]);

    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleErrors.push((p.args ?? []).map((a) => a.value ?? a.description ?? '').join(' '));
    });
    cdp.on('Log.entryAdded', (p) => {
      if (p.entry?.level === 'error') consoleErrors.push(p.entry.text || 'Log error');
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      exceptions.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'Uncaught exception');
    });
    cdp.on('Network.responseReceived', (p) => {
      const status = p.response?.status ?? 0;
      if (status >= 400) httpFailures.push({ url: p.response?.url ?? '', status });
    });

    await cdp.send('Page.navigate', { url: `${baseUrl}/` });
    let dom = null;

    for (let i = 0; i < 40; i += 1) {
      const evalRes = await cdp.send('Runtime.evaluate', {
        returnByValue: true,
        expression: `(() => {
          const nav = document.querySelector('sbc-side-nav');
          const navHtml = nav && nav.shadowRoot ? nav.shadowRoot.innerHTML.length : 0;
          const mainLen = (document.querySelector('main')?.innerText || '').trim().length;
          return { title: document.title, hasSideNav: Boolean(nav), navHtml, mainLen };
        })()`,
      });

      dom = evalRes?.result?.value ?? null;
      if (dom?.hasSideNav && dom.navHtml > 100 && dom.mainLen > 0) break;
      await sleep(250);
    }

    await sleep(750);
    cdp.close();

    if (!dom?.hasSideNav || dom.navHtml <= 100 || dom.mainLen <= 0) {
      throw new Error(`Workbench DOM failed to hydrate: ${JSON.stringify(dom)}`);
    }
    if (consoleErrors.length > 0 || exceptions.length > 0 || httpFailures.length > 0) {
      throw new Error(JSON.stringify({ consoleErrors, exceptions, httpFailures }, null, 2));
    }

    return dom;
  } finally {
    chrome.kill('SIGKILL');
    await fsp.rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function main() {
  const cfg = parseArgs(process.argv.slice(2));
  const manifest = await pollVersionManifest(cfg.url, cfg.expectedSha, cfg.attempts, cfg.intervalMs);
  const dom = await runBrowserCheck(cfg.url);

  console.log(JSON.stringify({
    ok: true, url: cfg.url, commitSha: manifest.commitSha, dom,
    consoleErrors: 0, exceptions: 0, httpFailures: 0,
  }, null, 2));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
