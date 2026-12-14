export interface ComponentPackageSpec {
  readonly id: string;
  readonly name: string;
  readonly dirName: string;
  readonly description: string;
  readonly sourceSubdir: 'core' | 'platform' | 'backend' | 'media' | 'components' | null;
  readonly internalDeps: ReadonlyArray<string>;
  readonly externalDeps: Readonly<Record<string, string>>;
}

export const COMPONENT_PACKAGE_SCOPE = '@openclient';

/**
 * Canonical publishable npm package breakdown for `shared-browser-client-components`.
 * Ordered from foundational primitives up to the umbrella package so
 * `@build-once-spa/npm-publisher` can publish and verify them topologically.
 */
const RAW_COMPONENT_PACKAGE_SPECS: ReadonlyArray<ComponentPackageSpec> = [
  {
    id: 'core',
    name: '@openclient/sbc-core',
    dirName: 'sbc-core',
    description: 'Framework-agnostic EventBus, reactive signals/store, i18n, router, compliance gates, storage, PWA, and SEO primitives.',
    sourceSubdir: 'core',
    internalDeps: [],
    externalDeps: { '@build-once-spa/runtime-base-path': '^0.1.0' },
  },
  {
    id: 'platform',
    name: '@openclient/sbc-platform',
    dirName: 'sbc-platform',
    description: '14-target DeviceContext capability contracts, unified LRUD/Gamepad input, spatial DOM navigation, OEM hooks/TTS, IAP billing, and automation bridge.',
    sourceSubdir: 'platform',
    internalDeps: ['@openclient/sbc-core'],
    externalDeps: { '@build-once-spa/runtime-base-path': '^0.1.0' },
  },
  {
    id: 'backend',
    name: '@openclient/sbc-backend',
    dirName: 'sbc-backend',
    description: 'MediaBackendContract DI adapters (Streaming OTT, Jellyfin REST, InMemory) with single-flight 401 refresh and exponential backoff retry.',
    sourceSubdir: 'backend',
    internalDeps: ['@openclient/sbc-core'],
    externalDeps: {},
  },
  {
    id: 'media',
    name: '@openclient/sbc-media',
    dirName: 'sbc-media',
    description: 'Shaka MSE/EME player engine, DRM controller, VAST/SSAI/PAL ads, BIF/subtitle parsers, QoE beacon transport, and concurrent-stream keep-alive.',
    sourceSubdir: 'media',
    internalDeps: ['@openclient/sbc-core', '@openclient/sbc-platform'],
    externalDeps: { 'shaka-player': '^5.3.8' },
  },
  {
    id: 'components',
    name: '@openclient/sbc-components',
    dirName: 'sbc-components',
    description: '33 zero-framework Custom Elements (sbc-*) spanning primitives, discovery, virtualized rails, account/compliance flows, video player, and live ecosystem.',
    sourceSubdir: 'components',
    internalDeps: ['@openclient/sbc-core', '@openclient/sbc-platform', '@openclient/sbc-media'],
    externalDeps: { '@build-once-spa/runtime-base-path': '^0.1.0' },
  },
  {
    id: 'umbrella',
    name: '@openclient/shared-browser-client-components',
    dirName: 'shared-browser-client-components',
    description: 'Umbrella package re-exporting all @openclient/sbc-* component and runtime packages.',
    sourceSubdir: null,
    internalDeps: [
      '@openclient/sbc-core',
      '@openclient/sbc-platform',
      '@openclient/sbc-backend',
      '@openclient/sbc-media',
      '@openclient/sbc-components',
    ],
    externalDeps: {},
  },
];

export const COMPONENT_PACKAGE_SPECS: ReadonlyArray<ComponentPackageSpec> =
  Object.freeze(RAW_COMPONENT_PACKAGE_SPECS);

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
  if (spec.sourceSubdir) {
    exportsField['./*'] = { types: './dist/*.d.ts', import: './dist/*.js' };
  } else {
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
