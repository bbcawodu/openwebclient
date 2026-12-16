import type { ComponentPackageSpec } from './packageSpecs.ts';

export {
  COMPONENT_PACKAGE_SCOPE,
  COMPONENT_PACKAGE_SPECS,
  type ComponentPackageSpec,
  type PackageSourceKind,
} from './packageSpecs.ts';

function resolveSourceDirectory(spec: ComponentPackageSpec): string {
  if (spec.source.type === 'domain') return `src/${spec.source.subdir}`;
  if (spec.source.type === 'domain-slice') {
    if (spec.source.subdirs.length === 1 && !spec.source.files?.length) {
      return `src/${spec.source.domain}/${spec.source.subdirs[0]}`;
    }
    return `src/${spec.source.domain}`;
  }
  if (spec.source.type === 'component-family' && spec.source.subdirs.length === 1) {
    return `src/components/${spec.source.subdirs[0]}`;
  }
  return spec.source.type === 'umbrella' ? 'src' : 'src/components';
}

export function buildComponentPackageManifest(
  spec: ComponentPackageSpec,
  version: string,
  options: { registryUrl?: string; access?: 'public' | 'restricted' } = {},
): Record<string, unknown> {
  const dependencies: Record<string, string> = { ...spec.externalDeps };
  for (const dep of spec.internalDeps) {
    dependencies[dep] = `^${version}`;
  }

  const isUmbrella = spec.source.type === 'umbrella';
  const sourceDir = resolveSourceDirectory(spec);
  const hasDirectSourceEntry =
    spec.source.type === 'domain' ||
    (spec.source.type === 'component-family' && spec.source.subdirs.length === 1) ||
    (spec.source.type === 'domain-slice' && spec.source.subdirs.length === 1 && !spec.source.files?.length);

  const exportsField: Record<string, unknown> = {
    '.': hasDirectSourceEntry
      ? { '@openclient/source': `./${sourceDir}/index.ts`, types: './dist/index.d.ts', import: './dist/index.js' }
      : { types: './dist/index.d.ts', import: './dist/index.js' },
  };

  if (spec.subpathExports) {
    for (const [subpath, target] of Object.entries(spec.subpathExports)) {
      exportsField[subpath] = { types: `${target}.d.ts`, import: `${target}.js` };
    }
  }

  if (isUmbrella) {
    for (const sub of ['core', 'platform', 'backend', 'media', 'ui', 'components']) {
      exportsField[`./${sub}`] = { types: `./dist/${sub}.d.ts`, import: `./dist/${sub}.js` };
    }
  } else {
    exportsField['./*'] = { types: './dist/*.d.ts', import: './dist/*.js' };
  }

  return {
    name: spec.name,
    version,
    description: spec.description,
    type: 'module',
    sideEffects: false,
    main: './dist/index.js',
    types: './dist/index.d.ts',
    exports: exportsField,
    files: isUmbrella ? ['dist'] : ['dist', 'src'],
    repository: {
      type: 'git',
      url: 'https://github.com/bbcawodu/shared-browser-client-components.git',
      directory: resolveSourceDirectory(spec),
    },
    dependencies,
    publishConfig: {
      access: options.access ?? 'public',
      ...(options.registryUrl ? { registry: options.registryUrl } : {}),
    },
    license: 'MIT',
  };
}
