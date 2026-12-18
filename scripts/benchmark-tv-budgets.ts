#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** Aggregated uncompressed and level-9 gzip byte metrics for a compiled JS directory. */
export interface DirSizeMetrics {
  readonly files: number;
  readonly rawBytes: number;
  readonly gzipBytes: number;
  readonly rawKb: number;
  readonly gzipKb: number;
}

export async function measureJsDirectory(dir: string): Promise<DirSizeMetrics> {
  const chunks: Buffer[] = [];
  let rawBytes = 0;

  async function walk(cur: string): Promise<void> {
    let entries;
    try {
      entries = await fs.readdir(cur, { withFileTypes: true });
    } catch {
      return;
    }

    const sorted = [...entries].sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of sorted) {
      if (entry.name === '__tests__' || entry.name === '__fixtures__') continue;
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.name.endsWith('.js')) {
        const buf = await fs.readFile(full);
        chunks.push(buf);
        rawBytes += buf.length;
      }
    }
  }

  await walk(dir);
  const gzipBytes = chunks.length > 0 ? zlib.gzipSync(Buffer.concat(chunks), { level: 9 }).length : 0;
  return Object.freeze({
    files: chunks.length,
    rawBytes,
    gzipBytes,
    rawKb: Number((rawBytes / 1024).toFixed(2)),
    gzipKb: Number((gzipBytes / 1024).toFixed(2)),
  });
}

/** Maximum gzipped bundle budgets (in KiB) enforced for constrained smart-TV targets. */
export const TV_BUDGETS_GZIP_KB = Object.freeze({
  core: 30,
  platform: 25,
  corePlusPlatform: 55,
  fullLibrary60Components: 230,
});

async function measureJsDirectories(dirs: ReadonlyArray<string>): Promise<DirSizeMetrics> {
  const chunks: Buffer[] = [];
  let rawBytes = 0;

  async function walk(cur: string): Promise<void> {
    let entries;
    try {
      entries = await fs.readdir(cur, { withFileTypes: true });
    } catch {
      return;
    }

    const sorted = [...entries].sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of sorted) {
      if (entry.name === '__tests__' || entry.name === '__fixtures__') continue;
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.name.endsWith('.js')) {
        const buf = await fs.readFile(full);
        chunks.push(buf);
        rawBytes += buf.length;
      }
    }
  }

  for (const dir of dirs) await walk(dir);
  const gzipBytes = chunks.length > 0 ? zlib.gzipSync(Buffer.concat(chunks), { level: 9 }).length : 0;
  return Object.freeze({
    files: chunks.length,
    rawBytes,
    gzipBytes,
    rawKb: Number((rawBytes / 1024).toFixed(2)),
    gzipKb: Number((gzipBytes / 1024).toFixed(2)),
  });
}

export async function runTvBudgetBenchmark(rootDir = ROOT) {
  const pkgs = path.join(rootDir, 'packages');
  const [core, platform, backend, media, components, fullLibrary] = await Promise.all([
    measureJsDirectory(path.join(pkgs, 'core', 'dist')),
    measureJsDirectory(path.join(pkgs, 'platform', 'dist')),
    measureJsDirectories([
      path.join(pkgs, 'backend-contract', 'dist'),
      path.join(pkgs, 'backend-jellyfin', 'dist'),
      path.join(pkgs, 'backend-ott', 'dist'),
    ]),
    measureJsDirectories([
      path.join(pkgs, 'media-core', 'dist'),
      path.join(pkgs, 'media-shaka', 'dist'),
      path.join(pkgs, 'media-ads', 'dist'),
      path.join(pkgs, 'media-books', 'dist'),
    ]),
    measureJsDirectories([
      path.join(pkgs, 'ui-kit', 'dist'),
      path.join(pkgs, 'ui-player', 'dist'),
      path.join(pkgs, 'ui-catalog', 'dist'),
      path.join(pkgs, 'ui-ecosystem', 'dist'),
      path.join(pkgs, 'all', 'dist'),
    ]),
    measureJsDirectories([
      path.join(pkgs, 'core', 'dist'),
      path.join(pkgs, 'platform', 'dist'),
      path.join(pkgs, 'backend-contract', 'dist'),
      path.join(pkgs, 'backend-jellyfin', 'dist'),
      path.join(pkgs, 'backend-ott', 'dist'),
      path.join(pkgs, 'media-core', 'dist'),
      path.join(pkgs, 'media-shaka', 'dist'),
      path.join(pkgs, 'media-ads', 'dist'),
      path.join(pkgs, 'media-books', 'dist'),
      path.join(pkgs, 'ui-kit', 'dist'),
      path.join(pkgs, 'ui-player', 'dist'),
      path.join(pkgs, 'ui-catalog', 'dist'),
      path.join(pkgs, 'ui-ecosystem', 'dist'),
      path.join(pkgs, 'all', 'dist'),
    ]),
  ]);

  const corePlusPlatformGzipKb = Number((core.gzipKb + platform.gzipKb).toFixed(2));
  const violations: string[] = [];

  if (core.gzipKb > TV_BUDGETS_GZIP_KB.core) {
    violations.push(`core gzip ${core.gzipKb}KB > ${TV_BUDGETS_GZIP_KB.core}KB`);
  }
  if (platform.gzipKb > TV_BUDGETS_GZIP_KB.platform) {
    violations.push(`platform gzip ${platform.gzipKb}KB > ${TV_BUDGETS_GZIP_KB.platform}KB`);
  }

  if (corePlusPlatformGzipKb > TV_BUDGETS_GZIP_KB.corePlusPlatform) {
    violations.push(`core+platform gzip ${corePlusPlatformGzipKb}KB > ${TV_BUDGETS_GZIP_KB.corePlusPlatform}KB`);
  }
  if (fullLibrary.gzipKb > TV_BUDGETS_GZIP_KB.fullLibrary60Components) {
    violations.push(`fullLibrary gzip ${fullLibrary.gzipKb}KB > ${TV_BUDGETS_GZIP_KB.fullLibrary60Components}KB`);
  }

  return Object.freeze({
    ok: violations.length === 0,
    budgetsGzipKb: TV_BUDGETS_GZIP_KB,
    domains: { core, platform, backend, media, components },
    corePlusPlatformGzipKb,
    fullLibrary,
    violations,
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await runTvBudgetBenchmark();
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exit(1);
}
