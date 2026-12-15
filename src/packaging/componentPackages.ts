import type { ComponentPackageSpec } from './packageSpecs.ts';

export {
  COMPONENT_PACKAGE_SCOPE,
  COMPONENT_PACKAGE_SPECS,
  type ComponentPackageSpec,
  type PackageSourceKind,
} from './packageSpecs.ts';

export function buildComponentPackageManifest(
  spec: ComponentPackageSpec,
  version: string,
  options: { registryUrl?: string; access?: 'public' | 'restricted' } = {},
): Record<string, unknown> {
  const dependencies: Record<string, string> = { ...spec.externalDeps };
  for (const dep of spec.internalDeps) {
    dependencies[dep] = `^${version}`;
  }

  const exportsField: Record<string, unknown> = {
    '.': { types: './dist/index.d.ts', import: './dist/index.js' },
  };
  if (spec.source.type === 'domain' || spec.source.type === 'component-family' || spec.source.type === 'dom-utils') {
    exportsField['./*'] = { types: './dist/*.d.ts', import: './dist/*.js' };
  } else if (spec.source.type === 'umbrella') {
    for (const sub of ['core', 'platform', 'backend', 'media', 'components']) {
      exportsField[`./${sub}`] = { types: `./dist/${sub}.d.ts`, import: `./dist/${sub}.js` };
    }
  }

  return {
    name: spec.name,
    version,
    description: spec.description,
    type: 'module',
    main: './dist/index.js',
    types: './dist/index.d.ts',
    exports: exportsField,
    files: ['dist'],
    dependencies,
    publishConfig: {
      access: options.access ?? 'public',
      ...(options.registryUrl ? { registry: options.registryUrl } : {}),
    },
    license: 'MIT',
  };
}
