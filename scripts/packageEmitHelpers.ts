import fs from 'node:fs/promises';
import path from 'node:path';
import type { ComponentPackageSpec } from '../src/packaging/index.ts';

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
  const withDomUtils = source
    .replace(/(from\s+['"])(?:\.\.\/)+domUtils(?:\.js)?(['"])/g, `$1@openclient/sbc-dom-utils$2`)
    .replace(/(from\s+['"])(?:\.\.\/)+tokens(?:\.js)?(['"])/g, `$1@openclient/sbc-dom-utils/tokens$2`);

  return withDomUtils.replace(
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

async function emitComponentFamily(
  distLib: string,
  subdirs: ReadonlyArray<string>,
  pkgDistDir: string,
): Promise<void> {
  if (subdirs.length === 1) {
    const only = subdirs[0] ?? '';
    await copyAndRewriteDir(path.join(distLib, 'components', only), pkgDistDir, null);
    return;
  }

  const barrelLines: string[] = [];
  for (const sub of subdirs) {
    await copyAndRewriteDir(path.join(distLib, 'components', sub), path.join(pkgDistDir, sub), null);
    barrelLines.push(`export * from './${sub}/index.js';`);
  }

  const barrel = `${barrelLines.join('\n')}\n`;
  await fs.writeFile(path.join(pkgDistDir, 'index.js'), barrel, 'utf8');
  await fs.writeFile(path.join(pkgDistDir, 'index.d.ts'), barrel, 'utf8');
}

async function emitUmbrellaPackage(pkgDistDir: string): Promise<void> {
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

export async function emitPackageFiles(
  distLib: string,
  spec: ComponentPackageSpec,
  pkgDistDir: string,
): Promise<void> {
  if (spec.source.type === 'domain') {
    await copyAndRewriteDir(path.join(distLib, spec.source.subdir), pkgDistDir, spec.source.subdir);
    return;
  }

  if (spec.source.type === 'dom-utils') {
    for (const ext of ['js', 'd.ts']) {
      const src = await fs.readFile(path.join(distLib, 'components', `domUtils.${ext}`), 'utf8');
      await fs.writeFile(path.join(pkgDistDir, `index.${ext}`), src, 'utf8');
      const tok = await fs.readFile(path.join(distLib, 'components', `tokens.${ext}`), 'utf8');
      await fs.writeFile(path.join(pkgDistDir, `tokens.${ext}`), tok, 'utf8');
    }
    return;
  }

  if (spec.source.type === 'component-family') {
    await emitComponentFamily(distLib, spec.source.subdirs, pkgDistDir);
    return;
  }

  if (spec.source.type === 'components-barrel') {
    const content = `${COMPONENT_FAMILY_PACKAGES.map((pkg) => `export * from '${pkg}';`).join('\n')}\n`;
    await fs.writeFile(path.join(pkgDistDir, 'index.js'), content, 'utf8');
    await fs.writeFile(path.join(pkgDistDir, 'index.d.ts'), content, 'utf8');
    return;
  }

  await emitUmbrellaPackage(pkgDistDir);
}
