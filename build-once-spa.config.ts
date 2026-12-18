import { defineGovernanceConfig } from '@build-once-spa/governance';

export default defineGovernanceConfig({
  presets: ['rfc-001', 'spa-app'],
  lint: {
    noFrameworks: true,
    allowedCastFiles: [
      'registry.ts',
      'httpClient.ts',
      'createReactiveStore.ts',
      'pwaManager.ts',
      'seoMetadataManager.ts',
      'createDrmController.ts',
      'automationBridge.ts',
      'lgSystemUiBridge.ts',
      'oemNetworkListener.ts',
      'ttsEngine.ts',
      'getScreenSize.ts',
      'deviceAPI.ts',
      'exitAppCallback.ts',
      'vizio/index.ts',
      'domUtils.ts',
      'loadMediaController.ts',
    ],
  },
  coverage: {
    minLines: 80,
    minBranches: 75,
    minFuncs: 80,
    includes: ['packages/*/dist/**'],
    excludes: ['**/__tests__/**'],
  },
  rfcScore: {
    rfcRepo: 'bbcawodu/engineering-rfcs',
    rfcRef: 'v2.16',
    baseRef: 'origin/main',
    failUnder: 85,
    warnUnder: 95,
  },
  pr: {
    requireTicket: true,
    requireConventionalTitle: true,
  },
});
