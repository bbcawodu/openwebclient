import type { ComponentPackageSpec } from './packageSpecs.ts';

export {
  COMPONENT_PACKAGE_SCOPE,
  COMPONENT_PACKAGE_SPECS,
  type ComponentPackageSpec,
  type PackageSourceKind,
} from './packageSpecs.ts';

function resolveSourceDirectory(spec: ComponentPackageSpec): string {
  return `packages/${spec.dirName}`;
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
  const exportsField: Record<string, unknown> = {
    '.': {
      '@openclient/source': './src/index.ts',
      types: './dist/index.d.ts',
      import: './dist/index.js',
    },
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
      url: 'https://github.com/openwebclient/openwebclient.git',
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
