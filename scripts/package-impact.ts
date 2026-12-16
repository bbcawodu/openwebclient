#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKAGES_DIR = path.resolve(__dirname, '..', 'packages');

interface WorkspacePkgInfo {
  readonly name: string;
  readonly dirName: string;
  readonly internalDeps: ReadonlyArray<string>;
}

async function loadWorkspacePackages(): Promise<ReadonlyArray<WorkspacePkgInfo>> {
  const entries = await fs.readdir(PACKAGES_DIR, { withFileTypes: true });
  const pkgs: WorkspacePkgInfo[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const raw = await fs.readFile(path.join(PACKAGES_DIR, entry.name, 'package.json'), 'utf8');
    const pkg = JSON.parse(raw) as { name: string; dependencies?: Record<string, string> };
    const internalDeps = Object.keys(pkg.dependencies ?? {})
      .filter((dep) => dep.startsWith('@openwebclient/'))
      .sort();

    pkgs.push({ name: pkg.name, dirName: entry.name, internalDeps });
  }

  return pkgs;
}

async function findImpact(target: string): Promise<void> {
  const specs = await loadWorkspacePackages();
  const clean = target.replace(/\\/g, '/').replace(/^\.\//, '');
  const owner = specs.find(
    (s) => s.name === clean || s.dirName === clean || clean.startsWith(`packages/${s.dirName}/`),
  );

  if (!owner) {
    console.error(`No @openwebclient package owns "${target}". Pass a package name or packages/<pkg>/... path.`);
    process.exit(1);
  }

  const direct = specs.filter((s) => s.internalDeps.includes(owner.name)).map((s) => s.name);
  const transitive = new Set<string>(direct);

  let grew = true;
  while (grew) {
    grew = false;
    for (const spec of specs) {
      if (!transitive.has(spec.name) && spec.internalDeps.some((d) => transitive.has(d))) {
        transitive.add(spec.name);
        grew = true;
      }
    }
  }

  console.log(
    JSON.stringify(
      {
        input: path.normalize(target),
        ownerPackage: owner.name,
        packageDirectory: `packages/${owner.dirName}`,
        upstreamInternalDeps: owner.internalDeps,
        directDownstreamPackages: direct,
        allAffectedDownstreamPackages: [...transitive],
      },
      null,
      2,
    ),
  );
}

const query = process.argv[2];
if (!query) {
  console.error('Usage: npm run graph:impact -- <packages/<pkg>/src/file.ts | @openwebclient/pkg>');
  process.exit(1);
}

await findImpact(query);
