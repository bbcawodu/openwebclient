#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COMPONENT_PACKAGE_SPECS,
  buildComponentPackageManifest,
} from '../src/packaging/index.ts';
import { emitPackageFiles } from './packageEmitHelpers.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_LIB = path.join(ROOT, 'dist-lib');
const OUT_DIR = path.join(ROOT, 'dist-packages');

async function main(): Promise<void> {
  const rootPkg = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8')) as {
    version?: string;
  };
  const version = rootPkg.version || '0.1.0';
  const registryUrl = process.env['NPM_REGISTRY_URL'] || undefined;

  await fs.rm(OUT_DIR, { recursive: true, force: true });
  await fs.mkdir(OUT_DIR, { recursive: true });

  const prepared: Array<{ name: string; version: string; dir: string }> = [];
  for (const spec of COMPONENT_PACKAGE_SPECS) {
    const pkgDir = path.join(OUT_DIR, spec.dirName);
    const pkgDistDir = path.join(pkgDir, 'dist');

    await fs.mkdir(pkgDistDir, { recursive: true });
    await emitPackageFiles(DIST_LIB, spec, pkgDistDir);

    const manifest = buildComponentPackageManifest(spec, version, { registryUrl });
    await fs.writeFile(path.join(pkgDir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    prepared.push({ name: spec.name, version, dir: path.relative(ROOT, pkgDir) });
  }

  console.log(JSON.stringify({ ok: true, count: prepared.length, packages: prepared }, null, 2));
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
