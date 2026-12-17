import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  COMPONENT_REGISTRY,
  SbcAuditTracePanel,
  SbcBeforeAfterCard,
  SbcColdStartBanner,
} from '../../../../dist-lib/components/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('Cold-Start UX Structural Primitives (RFC-001 §10.6 Level 2)', () => {
  it('should render SbcColdStartBanner steps, glossary chips, 1-click proof event, and collapse toggle', () => {
    const banner = mountComponent(SbcColdStartBanner, {
      attrs: { heading: '30-Second Proof', summary: 'Verify boundaries live.', 'cta-label': 'Run Proof' },
      props: {
        steps: [
          { id: 'overview', label: 'Inspect God-View', detail: 'See all tenants.' },
          { id: 'attack', label: 'Probe Boundary', detail: 'Verify HTTP 403.' },
        ],
        glossary: [{ term: 'ABAC', meaning: 'Attribute-based access control locked by IAM.' }],
      },
    });

    assert.ok(banner.root.innerHTML.includes('Inspect God-View'));
    assert.ok(banner.root.innerHTML.includes('ABAC'));

    banner.root.querySelector('button[data-action="run-proof"]')?.click();
    assert.equal(banner.dispatched[0]?.type, 'sbc-cold-start-run');

    banner.root.querySelector('button[data-step-id="attack"]')?.click();
    assert.equal(banner.dispatched[1]?.type, 'sbc-cold-start-step');
    assert.equal(banner.dispatched[1]?.detail.stepId, 'attack');

    banner.root.querySelector('button[data-action="toggle"]')?.click();
    assert.equal(banner.el.collapsed, true);
    assert.equal(banner.root.innerHTML.includes('Inspect God-View'), false);
  });

  it('should render SbcBeforeAfterCard with escaped failure and success contrast blocks', () => {
    const card = mountComponent(SbcBeforeAfterCard, {
      props: {
        contrast: {
          beforeTitle: 'Naive Filter',
          beforeCode: 'SELECT * FROM cases',
          beforeDetail: 'Leaks all hospitals on 1 bug.',
          afterTitle: 'IAM LeadingKeys',
          afterCode: 'PK = TENANT#hospital-north',
          afterDetail: 'AWS blocks cross-tenant queries at IAM layer.',
        },
      },
    });

    assert.ok(card.root.innerHTML.includes('Naive Filter'));
    assert.ok(card.root.innerHTML.includes('PK = TENANT#hospital-north'));
  });

  it('should render SbcAuditTracePanel empty guidance, ALLOW/DENY entries, and Clear Trace action', () => {
    const panel = mountComponent(SbcAuditTracePanel, {
      attrs: { heading: 'IAM Trace' },
    });
    assert.ok(panel.root.innerHTML.includes('Trigger any action'));

    panel.el.entries = [
      {
        allowed: false,
        statusLabel: 'DENY 403 · IAM_LEADING_KEYS_DENY',
        caller: 'Westside Coordinator',
        operation: 'GetItem(TENANT#hospital-north)',
        enforcementLayer: 'AWS IAM LeadingKeys',
        evaluatedRule: 'PK not in allowed keys',
        plainExplanation: 'Blocked before application code.',
      },
    ];
    assert.ok(panel.root.innerHTML.includes('IAM_LEADING_KEYS_DENY'));
    assert.ok(panel.root.innerHTML.includes('Westside Coordinator'));

    panel.root.querySelector('button[data-action="clear"]')?.click();
    assert.equal(panel.dispatched[0]?.type, 'sbc-audit-clear');
    assert.equal(panel.el.entries.length, 0);
    assert.ok('sbc-cold-start-banner' in COMPONENT_REGISTRY);
    assert.ok('sbc-before-after-card' in COMPONENT_REGISTRY);
    assert.ok('sbc-audit-trace-panel' in COMPONENT_REGISTRY);
  });
});
