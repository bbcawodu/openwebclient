#!/usr/bin/env node
import path from 'node:path';
import {
  COMPONENT_PACKAGE_SPECS,
  type ComponentPackageSpec,
} from '../src/packaging/index.ts';

function matchesFile(spec: ComponentPackageSpec, relPath: string): boolean {
  const clean = relPath.replace(/\\/g, '/').replace(/^\.\//, '');
  if (spec.source.type === 'domain') return clean.startsWith(`src/${spec.source.subdir}/`);

  if (spec.source.type === 'domain-slice') {
    const base = `src/${spec.source.domain}/`;
    if (!clean.startsWith(base)) return false;
    const rest = clean.slice(base.length);
    if (spec.source.subdirs.some((s) => rest.startsWith(`${s}/`))) return true;
    return (spec.source.files ?? []).some((f) => rest === `${f}.ts` || rest === `${f}.js`);
  }

  if (spec.source.type === 'ui-kit') {
    if (clean === 'src/components/domUtils.ts' || clean === 'src/components/tokens.ts') return true;
    return spec.source.subdirs.some((s) => clean.startsWith(`src/components/${s}/`));
  }

  if (spec.source.type === 'component-family') {
    return spec.source.subdirs.some((s) => clean.startsWith(`src/components/${s}/`));
  }

  return false;
}

function findImpact(target: string): void {
  const owner =
    COMPONENT_PACKAGE_SPECS.find((s) => s.name === target || s.dirName === target) ??
    COMPONENT_PACKAGE_SPECS.find((s) => matchesFile(s, target));

  if (!owner) {
    console.error(`No @openwebclient package owns "${target}". Pass a package name or src/... path.`);
    process.exit(1);
  }

  const direct = COMPONENT_PACKAGE_SPECS.filter((s) => s.internalDeps.includes(owner.name)).map((s) => s.name);
  const transitive = new Set<string>(direct);

  let grew = true;
  while (grew) {
    grew = false;
    for (const spec of COMPONENT_PACKAGE_SPECS) {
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
  console.error('Usage: npm run graph:impact -- <src/path/to/file.ts | @openwebclient/pkg>');
  process.exit(1);
}

findImpact(query);
