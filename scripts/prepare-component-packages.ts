#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COMPONENT_PACKAGE_SPECS,
  buildComponentPackageManifest,
  type ComponentPackageSpec,
} from '../src/packaging/index.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_LIB = path.join(ROOT, 'dist-lib');
const OUT_DIR = path.join(ROOT, 'dist-packages');

const DOMAIN_PACKAGE_MAP: Readonly<Record<string, string>> = {
  core: '@openclient/sbc-core',
  platform: '@openclient/sbc-platform',
  backend: '@openclient/sbc-backend',
  media: '@openclient/sbc-media',
};

const COMPONENT_FAMILY_PACKAGES = [
  '@openclient/sbc-atoms',
  '@openclient/sbc-primitives',
  '@openclient/sbc-discovery',
  '@openclient/sbc-account',
  '@openclient/sbc-flows',
  '@openclient/sbc-player',
  '@openclient/sbc-ecosystem',
];

function rewriteImports(source: string, ownDomain: string | null): string {
  let out = source.replace(
    /(from\s+['"])(?:\.\.\/)+domUtils(?:\.js)?(['"])/g,
    `$1@openclient/sbc-dom-utils$2`,
  );
  out = out.replace(
    /(from\s+['"])(?:\.\.\/)+tokens(?:\.js)?(['"])/g,
    `$1@openclient/sbc-dom-utils/tokens$2`,
  );
  out = out.replace(
    /(from\s+['"])((?:\.\.\/)+)(core|platform|backend|media)\/([^'"]+?)(?:\.js)?(['"])/g,
    (full, prefix: string, _dots: string, domain: string, subpath: string, quote: string) => {
      if (domain === ownDomain) return full;
      const pkgName = DOMAIN_PACKAGE_MAP[domain];
      if (!pkgName) return full;
      const cleanSub = subpath.replace(/\/index$/, '');
      if (cleanSub === 'index' || cleanSub === '') return `${prefix}${pkgName}${quote}`;
      return `${prefix}${pkgName}/${cleanSub}${quote}`;
    },
  );
  return out;
}

async function copyAndRewriteDir(srcDir: string, destDir: string, ownDomain: string | null): Promise<void> {
  await fs.mkdir(destDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '__tests__' || entry.name === '__fixtures__') continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyAndRewriteDir(srcPath, destPath, ownDomain);
    } else if (entry.name.endsWith('.js') || entry.name.endsWith('.d.ts')) {
      const content = await fs.readFile(srcPath, 'utf8');
      await fs.writeFile(destPath, rewriteImports(content, ownDomain), 'utf8');
    }
  }
}

async function emitPackageFiles(spec: ComponentPackageSpec, pkgDistDir: string): Promise<void> {
  if (spec.source.type === 'domain') {
    await copyAndRewriteDir(path.join(DIST_LIB, spec.source.subdir), pkgDistDir, spec.source.subdir);
    return;
  }
  if (spec.source.type === 'dom-utils') {
    for (const ext of ['js', 'd.ts']) {
      const src = await fs.readFile(path.join(DIST_LIB, 'components', `domUtils.${ext}`), 'utf8');
      await fs.writeFile(path.join(pkgDistDir, `index.${ext}`), src, 'utf8');
      const tok = await fs.readFile(path.join(DIST_LIB, 'components', `tokens.${ext}`), 'utf8');
      await fs.writeFile(path.join(pkgDistDir, `tokens.${ext}`), tok, 'utf8');
    }
    return;
  }
  if (spec.source.type === 'component-family') {
    if (spec.source.subdirs.length === 1) {
      const only = spec.source.subdirs[0] ?? '';
      await copyAndRewriteDir(path.join(DIST_LIB, 'components', only), pkgDistDir, null);
      return;
    }
    const barrelLines: string[] = [];
    for (const sub of spec.source.subdirs) {
      await copyAndRewriteDir(path.join(DIST_LIB, 'components', sub), path.join(pkgDistDir, sub), null);
      barrelLines.push(`export * from './${sub}/index.js';`);
    }
    const barrel = `${barrelLines.join('\n')}\n`;
    await fs.writeFile(path.join(pkgDistDir, 'index.js'), barrel, 'utf8');
    await fs.writeFile(path.join(pkgDistDir, 'index.d.ts'), barrel, 'utf8');
    return;
  }
  if (spec.source.type === 'components-barrel') {
    const lines = COMPONENT_FAMILY_PACKAGES.map((pkg) => `export * from '${pkg}';`);
    const content = `${lines.join('\n')}\n`;
    await fs.writeFile(path.join(pkgDistDir, 'index.js'), content, 'utf8');
    await fs.writeFile(path.join(pkgDistDir, 'index.d.ts'), content, 'utf8');
    return;
  }
  const domainPairs = [
    ...Object.entries(DOMAIN_PACKAGE_MAP),
    ['components', '@openclient/sbc-components'] as const,
  ];
  const indexContent = `${domainPairs.map(([, pkg]) => `export * from '${pkg}';`).join('\n')}\n`;
  await fs.writeFile(path.join(pkgDistDir, 'index.js'), indexContent, 'utf8');
  await fs.writeFile(path.join(pkgDistDir, 'index.d.ts'), indexContent, 'utf8');
  for (const [domain, pkg] of domainPairs) {
    const line = `export * from '${pkg}';\n`;
    await fs.writeFile(path.join(pkgDistDir, `${domain}.js`), line, 'utf8');
    await fs.writeFile(path.join(pkgDistDir, `${domain}.d.ts`), line, 'utf8');
  }
}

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
    await emitPackageFiles(spec, pkgDistDir);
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
