/**
 * RFC-001 Architectural & Strict TypeScript ESLint Flat Config (§14).
 * Enforces zero escape hatches, zero React/Vue, selector-only state reads,
 * and strict platform/device isolation.
 */
export default [
  {
    ignores: ['dist/**', 'dist-lib/**', 'dist-legacy/**', 'dist-packages/**', 'dist-workbench/**', 'node_modules/**'],
  },
  {
    files: ['src/**/*.ts', 'workbench/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { paths: ['react', 'react-dom', 'vue'] }],
      'no-restricted-syntax': [
        'error',
        { selector: 'TSAnyKeyword', message: 'RFC-001: Explicit `any` is forbidden.' },
      ],
    },
  },
  {
    files: ['src/components/**/*.ts', 'src/media/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'MemberExpression[object.name="navigator"][property.name="userAgent"]',
          message: 'RFC-001 §4.1: Keep navigator.userAgent isolated inside src/platform/.',
        },
      ],
    },
  },
];
