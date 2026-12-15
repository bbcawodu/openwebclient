#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COMPONENT_PACKAGE_SPECS,
  buildComponentPackageManifest,
  type ComponentPackageSpec,
} from '../src/packaging/index.ts';
import { emitPackageFiles } from './packageEmitHelpers.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_LIB = path.join(ROOT, 'dist-lib');
const OUT_DIR = path.join(ROOT, 'dist-packages');

function renderGeneratedPackageReadme(spec: ComponentPackageSpec, version: string): string {
  const deps = [...spec.internalDeps, ...Object.keys(spec.externalDeps)];
  const subpaths = Object.keys(spec.subpathExports ?? {});
  const depLine = deps.length > 0 ? deps.map((d) => `\`${d}\``).join(', ') : 'None (zero runtime dependencies)';
  const subpathSection = subpaths.length > 0
    ? `\n## Subpath Exports\n\n${subpaths.map((s) => `- \`${spec.name}/${s.replace(/^\.\//, '')}\``).join('\n')}\n`
    : '';

  return `<div align="center">

# ${spec.name}

**${spec.description}**

![Version](https://img.shields.io/badge/version-${encodeURIComponent(version)}-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

[<kbd>&nbsp;Install&nbsp;</kbd>](#install) [<kbd>&nbsp;Usage & Demos&nbsp;</kbd>](#usage--demos)

</div>

---

- **Version:** \`${version}\`
- **Dependencies:** ${depLine}

## Install

\`\`\`bash
npm install ${spec.name}
\`\`\`
${subpathSection}
## Usage & Demos

Generated deterministically from \`shared-browser-client-components\` (\`src/packaging/packageSpecs.ts\`). See the repository root \`README.md\` and \`DEMO.md\` for full architecture, walkthroughs, and local/remote registry publishing guides.
`;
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
    await emitPackageFiles(DIST_LIB, spec, pkgDistDir);

    const manifest = buildComponentPackageManifest(spec, version, { registryUrl });
    await fs.writeFile(path.join(pkgDir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    await fs.writeFile(path.join(pkgDir, 'README.md'), renderGeneratedPackageReadme(spec, version), 'utf8');
    prepared.push({ name: spec.name, version, dir: path.relative(ROOT, pkgDir) });
  }

  console.log(JSON.stringify({ ok: true, count: prepared.length, packages: prepared }, null, 2));
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
