#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { stampVersionManifest } from '@build-once-spa/deploy-cli';
import { createViteRuntimeBootstrapScript } from '@build-once-spa/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

async function copyDir(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });

  // Inject @build-once-spa/vite synchronous runtime base-path bootstrap into index.html
  const rawHtml = await fs.readFile(path.join(ROOT, 'workbench', 'index.html'), 'utf8');
  const bootstrapScript = `<script>${createViteRuntimeBootstrapScript()}</script>`;
  const html = rawHtml.replace('<!-- __BUILD_ONCE_BOOTSTRAP__ -->', bootstrapScript);
  await fs.writeFile(path.join(DIST, 'index.html'), html, 'utf8');

  // Copy all compiled TypeScript workbench modules + compiled library + @build-once-spa/runtime-base-path dist
  const workbenchOutDir = path.join(ROOT, 'dist-workbench', 'workbench');
  const wbEntries = await fs.readdir(workbenchOutDir, { withFileTypes: true });
  for (const entry of wbEntries) {
    if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
    const rawJs = await fs.readFile(path.join(workbenchOutDir, entry.name), 'utf8');
    await fs.writeFile(
      path.join(DIST, entry.name),
      rawJs
        .replaceAll("'../src/index.js'", "'./src/index.js'")
        .replaceAll('"../src/index.js"', '"./src/index.js"'),
      'utf8',
    );
  }
  await copyDir(path.join(ROOT, 'dist-lib'), path.join(DIST, 'src'));

  const runtimeDist = path.join(
    ROOT,
    'node_modules',
    '@build-once-spa',
    'runtime-base-path',
    'dist',
  );
  await copyDir(runtimeDist, path.join(DIST, 'vendor', 'runtime-base-path'));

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

  console.log('Built shared-browser-client-components workbench into', DIST);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
