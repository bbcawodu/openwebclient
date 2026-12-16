#!/usr/bin/env node
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { stampVersionManifest } from '@build-once-spa/deploy-cli';
import { createViteRuntimeBootstrapScript } from '@build-once-spa/vite';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST, 'assets'), { recursive: true });

  // Inject @build-once-spa/vite synchronous runtime base-path bootstrap into index.html
  const rawHtml = await fs.readFile(path.join(ROOT, 'workbench', 'index.html'), 'utf8');
  const bootstrapScript = `<script>${createViteRuntimeBootstrapScript()}</script>`;
  const html = rawHtml.replace('<!-- __BUILD_ONCE_BOOTSTRAP__ -->', bootstrapScript);
  await fs.writeFile(path.join(DIST, 'index.html'), html, 'utf8');

  // Bundle workbench + library into one ad-blocker-safe neutral ESM asset (zero /analytics.js or /ads/* requests)
  const rolldownBin = path.join(ROOT, 'node_modules', '.bin', 'rolldown');
  const entryFile = path.join(ROOT, 'workbench', 'app.ts');
  const outBundle = path.join(DIST, 'assets', 'workbench-app.js');
  await execFileAsync(rolldownBin, [
    entryFile,
    '-o',
    outBundle,
    '-f',
    'esm',
    '-p',
    'browser',
    '-m',
    '--no-code-splitting',
  ]);

  // Bundle Google Shaka Player locally (zero external CDN dependency)
  const shakaSrc = path.join(ROOT, 'node_modules', 'shaka-player', 'dist', 'shaka-player.compiled.js');
  await fs.mkdir(path.join(DIST, 'vendor', 'shaka-player'), { recursive: true });
  await fs.copyFile(shakaSrc, path.join(DIST, 'vendor', 'shaka-player', 'shaka-player.compiled.js'));

  // Stamp version.json via @build-once-spa/deploy-cli (never re-implemented locally)
  const commitSha = process.env.GITHUB_SHA || '1111aaaa2222bbbb';
  const ref = process.env.GITHUB_REF_NAME || 'main';
  await stampVersionManifest(DIST, {
    commitSha,
    ref,
    appName: 'shared-browser-client-workbench',
  });

  console.log('Built ad-blocker-safe shared-browser-client-components workbench into', DIST);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
