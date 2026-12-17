#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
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

  // Bundle workbench + library into one ad-blocker-safe content-hashed ESM asset (eliminates stale CDN/browser JS caching)
  const rolldownBin = path.join(ROOT, 'node_modules', '.bin', 'rolldown');
  const entryFile = path.join(ROOT, 'workbench', 'app.ts');
  const tempBundle = path.join(DIST, 'assets', 'workbench-app.tmp.js');
  await execFileAsync(rolldownBin, [
    entryFile,
    '-o',
    tempBundle,
    '-f',
    'esm',
    '-p',
    'browser',
    '-m',
    '--no-code-splitting',
  ]);

  const bundleBytes = await fs.readFile(tempBundle);
  const hash = createHash('sha256').update(bundleBytes).digest('hex').slice(0, 8);
  const hashedRel = `assets/workbench-app.${hash}.js`;
  await fs.rename(tempBundle, path.join(DIST, hashedRel));

  // Inject @build-once-spa/vite runtime base-path bootstrap & content-hashed asset path into index.html
  const rawHtml = await fs.readFile(path.join(ROOT, 'workbench', 'index.html'), 'utf8');
  const bootstrapScript = `<script>${createViteRuntimeBootstrapScript()}</script>`;
  const html = rawHtml
    .replace('<!-- __BUILD_ONCE_BOOTSTRAP__ -->', bootstrapScript)
    .replace('assets/workbench-app.js', hashedRel);
  await fs.writeFile(path.join(DIST, 'index.html'), html, 'utf8');

  // Bundle Google Shaka Player locally (zero external CDN dependency)
  const shakaSrc = path.join(ROOT, 'node_modules', 'shaka-player', 'dist', 'shaka-player.compiled.js');
  await fs.mkdir(path.join(DIST, 'vendor', 'shaka-player'), { recursive: true });
  await fs.copyFile(shakaSrc, path.join(DIST, 'vendor', 'shaka-player', 'shaka-player.compiled.js'));

  // Copy real 16:9 cinema artwork stills into dist/artwork/
  const artworkSrcDir = path.join(ROOT, 'workbench', 'artwork');
  const artworkDistDir = path.join(DIST, 'artwork');
  await fs.mkdir(artworkDistDir, { recursive: true });
  for (const file of await fs.readdir(artworkSrcDir)) {
    if (file.endsWith('.jpg') || file.endsWith('.png') || file.endsWith('.webp')) {
      await fs.copyFile(path.join(artworkSrcDir, file), path.join(artworkDistDir, file));
    }
  }

  // Stamp version.json via @build-once-spa/deploy-cli
  const commitSha = process.env.GITHUB_SHA || '1111aaaa2222bbbb';
  const ref = process.env.GITHUB_REF_NAME || 'main';
  await stampVersionManifest(DIST, {
    commitSha,
    ref,
    appName: 'shared-browser-client-workbench',
  });

  console.log(`Built content-hashed workbench (${hashedRel}) into`, DIST);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
