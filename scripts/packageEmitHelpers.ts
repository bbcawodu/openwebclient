import fs from 'node:fs/promises';
import path from 'node:path';
import type { ComponentPackageSpec } from '../src/packaging/index.ts';

function resolveCrossPackage(domain: string, subpath: string): string {
  const clean = subpath.replace(/\/index$/, '');
  if (domain === 'core' || domain === 'platform') return clean === 'index' || !clean ? `@openwebclient/${domain}` : `@openwebclient/${domain}/${clean}`;

  if (domain === 'backend') {
    if (clean.startsWith('jellyfin')) return '@openwebclient/backend-jellyfin';
    if (clean.startsWith('streamingOtt')) return '@openwebclient/backend-ott';
    return clean === 'index' || !clean ? '@openwebclient/backend-contract' : `@openwebclient/backend-contract/${clean}`;
  }

  if (domain === 'media') {
    if (clean.startsWith('shaka') || clean.startsWith('drm') || clean.startsWith('driver')) return '@openwebclient/media-shaka';
    if (clean.startsWith('ads')) return '@openwebclient/media-ads';
    if (clean.startsWith('books')) return '@openwebclient/media-books';
    return clean === 'index' || !clean ? '@openwebclient/media-core' : `@openwebclient/media-core/${clean}`;
  }

  return `@openwebclient/${domain}`;
}

function rewriteImports(source: string, ownDomain: string | null): string {
  const withUiKit = source
    .replace(/(from\s+['"])(?:\.\.\/)+domUtils(?:\.js)?(['"])/g, `$1@openwebclient/ui-kit/dom-utils$2`)
    .replace(/(from\s+['"])(?:\.\.\/)+tokens(?:\.js)?(['"])/g, `$1@openwebclient/ui-kit/tokens$2`)
    .replace(/(from\s+['"])(?:\.\.\/)+atoms\/[^'"]+(['"])/g, `$1@openwebclient/ui-kit$2`);

  return withUiKit.replace(
    /(from\s+['"])((?:\.\.\/)+)(core|platform|backend|media)\/([^'"]+?)(?:\.js)?(['"])/g,
    (full, prefix: string, _dots: string, domain: string, subpath: string, quote: string) =>
      domain === ownDomain ? full : `${prefix}${resolveCrossPackage(domain, subpath)}${quote}`,
  );
}

async function copyAndRewriteDir(srcDir: string, destDir: string, ownDomain: string | null): Promise<void> {
  await fs.mkdir(destDir, { recursive: true });

  for (const entry of await fs.readdir(srcDir, { withFileTypes: true })) {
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

async function writeBarrel(destDir: string, exportsList: ReadonlyArray<string>, name = 'index'): Promise<void> {
  const body = `${exportsList.map((e) => `export * from '${e}';`).join('\n')}\n`;
  await fs.writeFile(path.join(destDir, `${name}.js`), body, 'utf8');
  await fs.writeFile(path.join(destDir, `${name}.d.ts`), body, 'utf8');
}

async function emitDomainSlice(
  distLib: string,
  domain: 'backend' | 'media',
  files: ReadonlyArray<string>,
  subdirs: ReadonlyArray<string>,
  pkgDistDir: string,
): Promise<void> {
  const barrelPaths: string[] = [];

  for (const file of files) {
    for (const ext of ['js', 'd.ts']) {
      const src = await fs.readFile(path.join(distLib, domain, `${file}.${ext}`), 'utf8');
      await fs.writeFile(path.join(pkgDistDir, `${file}.${ext}`), rewriteImports(src, domain), 'utf8');
    }
    barrelPaths.push(`./${file}.js`);
  }

  for (const sub of subdirs) {
    const targetDir = subdirs.length === 1 && files.length === 0 ? pkgDistDir : path.join(pkgDistDir, sub);
    await copyAndRewriteDir(path.join(distLib, domain, sub), targetDir, domain);
    if (targetDir !== pkgDistDir) barrelPaths.push(`./${sub}/index.js`);
  }

  if (barrelPaths.length > 0) await writeBarrel(pkgDistDir, barrelPaths);
}

async function emitUmbrellaPackage(pkgDistDir: string): Promise<void> {
  const groups: ReadonlyArray<[string, ReadonlyArray<string>]> = [
    ['core', ['@openwebclient/core']],
    ['platform', ['@openwebclient/platform']],
    ['backend', ['@openwebclient/backend-contract', '@openwebclient/backend-jellyfin', '@openwebclient/backend-ott']],
    ['media', ['@openwebclient/media-core', '@openwebclient/media-shaka', '@openwebclient/media-ads', '@openwebclient/media-books']],
    ['ui', ['@openwebclient/ui-kit', '@openwebclient/ui-player', '@openwebclient/ui-catalog', '@openwebclient/ui-ecosystem']],
    ['components', ['@openwebclient/ui-kit', '@openwebclient/ui-player', '@openwebclient/ui-catalog', '@openwebclient/ui-ecosystem']],
  ];

  await writeBarrel(pkgDistDir, Array.from(new Set(groups.flatMap(([, pkgs]) => pkgs))));
  for (const [sub, pkgs] of groups) await writeBarrel(pkgDistDir, pkgs, sub);
}

export async function emitPackageFiles(distLib: string, spec: ComponentPackageSpec, pkgDistDir: string): Promise<void> {
  if (spec.source.type === 'domain') {
    await copyAndRewriteDir(path.join(distLib, spec.source.subdir), pkgDistDir, spec.source.subdir);
    return;
  }

  if (spec.source.type === 'domain-slice') {
    await emitDomainSlice(distLib, spec.source.domain, spec.source.files ?? [], spec.source.subdirs, pkgDistDir);
    return;
  }

  if (spec.source.type === 'ui-kit') {
    for (const file of ['domUtils', 'tokens']) {
      for (const ext of ['js', 'd.ts']) {
        await fs.writeFile(path.join(pkgDistDir, `${file}.${ext}`), await fs.readFile(path.join(distLib, 'components', `${file}.${ext}`), 'utf8'), 'utf8');
      }
    }

    for (const sub of spec.source.subdirs) await copyAndRewriteDir(path.join(distLib, 'components', sub), path.join(pkgDistDir, sub), null);
    await writeBarrel(pkgDistDir, ['./domUtils.js', './tokens.js', ...spec.source.subdirs.map((s) => `./${s}/index.js`)]);
    return;
  }

  if (spec.source.type === 'component-family') {
    if (spec.source.subdirs.length === 1) {
      await copyAndRewriteDir(path.join(distLib, 'components', spec.source.subdirs[0] ?? ''), pkgDistDir, null);
      return;
    }

    for (const sub of spec.source.subdirs) await copyAndRewriteDir(path.join(distLib, 'components', sub), path.join(pkgDistDir, sub), null);
    await writeBarrel(pkgDistDir, spec.source.subdirs.map((s) => `./${s}/index.js`));
    return;
  }

  await emitUmbrellaPackage(pkgDistDir);
}
