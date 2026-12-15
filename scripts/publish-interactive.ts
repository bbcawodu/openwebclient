#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPublishPlan } from '@build-once-spa/npm-publisher';
import { COMPONENT_PACKAGE_SCOPE } from '../src/packaging/index.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_PACKAGES = path.join(ROOT, 'dist-packages');

/** Publishable package directory and manifest coordinates resolved in topological order. */
export interface InteractivePublishTarget {
  readonly name: string;
  readonly version: string;
  readonly dir: string;
}

function isVersionPublished(name: string, version: string): boolean {
  const check = spawnSync('npm', ['view', `${name}@${version}`, 'version', '--prefer-online'], {
    encoding: 'utf8',
  });

  return check.status === 0 && check.stdout.trim() === version;
}

async function resolveTargets(): Promise<readonly InteractivePublishTarget[]> {
  const rootPkg = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8')) as {
    name: string;
    version: string;
  };
  const plan = await buildPublishPlan({
    packagesDir: DIST_PACKAGES,
    scope: COMPONENT_PACKAGE_SCOPE,
    skipRegistryCheck: true,
  });

  if (!plan.ok) {
    throw new Error(`Invalid publish plan: ${JSON.stringify(plan.entries, null, 2)}`);
  }

  return [
    { name: rootPkg.name, version: rootPkg.version, dir: ROOT },
    ...plan.entries.map((entry) => ({
      name: entry.name,
      version: entry.version,
      dir: entry.dir,
    })),
  ];
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const targets = await resolveTargets();
  let published = 0;
  let skipped = 0;
  let warnings = 0;

  for (const target of targets) {
    if (!dryRun && isVersionPublished(target.name, target.version)) {
      console.log(`[skip] ${target.name}@${target.version} already live`);
      skipped += 1;
      continue;
    }

    const args = dryRun
      ? ['publish', '--access', 'public', '--dry-run']
      : ['publish', '--access', 'public'];
    console.log(`\n==> ${dryRun ? 'Dry-run' : 'Publishing'} ${target.name}@${target.version}`);

    const res = spawnSync('npm', args, { cwd: target.dir, stdio: 'inherit' });
    if (res.status === 0) {
      published += 1;
    } else {
      console.log(`[warn] ${target.name} exited ${res.status ?? 1} (continuing)`);
      warnings += 1;
    }
  }

  console.log(`\nSummary: ok=${published}, skipped=${skipped}, warnings=${warnings}`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
