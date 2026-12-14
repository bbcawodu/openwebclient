#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COMPONENT_PACKAGE_SPECS,
  buildComponentPackageManifest,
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
  components: '@openclient/sbc-components',
};

function rewriteCrossDomainImports(source: string, ownDomain: string): string {
  return source.replace(
    /(from\s+['"])((?:\.\.\/)+)(core|platform|backend|media|components)\/([^'"]+?)(?:\.js)?(['"])/g,
    (full, prefix: string, _dots: string, domain: string, subpath: string, quote: string) => {
      if (domain === ownDomain) return full;
      const pkgName = DOMAIN_PACKAGE_MAP[domain];
      if (!pkgName) return full;
      const cleanSub = subpath.replace(/\/index$/, '');
      if (cleanSub === 'index' || cleanSub === '') {
        return `${prefix}${pkgName}${quote}`;
      }
      return `${prefix}${pkgName}/${cleanSub}${quote}`;
    },
  );
}

async function copyAndRewriteDir(srcDir: string, destDir: string, ownDomain: string): Promise<void> {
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
      await fs.writeFile(destPath, rewriteCrossDomainImports(content, ownDomain), 'utf8');
    }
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

    if (spec.sourceSubdir) {
      await copyAndRewriteDir(path.join(DIST_LIB, spec.sourceSubdir), pkgDistDir, spec.sourceSubdir);
    } else {
      const domainExports = Object.entries(DOMAIN_PACKAGE_MAP);
      const indexLines = domainExports.map(([, pkg]) => `export * from '${pkg}';`);
      await fs.writeFile(path.join(pkgDistDir, 'index.js'), `${indexLines.join('\n')}\n`, 'utf8');
      await fs.writeFile(path.join(pkgDistDir, 'index.d.ts'), `${indexLines.join('\n')}\n`, 'utf8');
      for (const [domain, pkg] of domainExports) {
        const line = `export * from '${pkg}';\n`;
        await fs.writeFile(path.join(pkgDistDir, `${domain}.js`), line, 'utf8');
        await fs.writeFile(path.join(pkgDistDir, `${domain}.d.ts`), line, 'utf8');
      }
    }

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
