import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createDeviceContext,
  detectTargetPlatform,
  PLATFORM_PROFILES,
} from '../../../dist-lib/platform/deviceContext.js';
import { DeployedDeviceKey } from '../../../dist-lib/platform/enums.js';

describe('createDeviceContext & PLATFORM_PROFILES', () => {
  it('supports all 14 canonical client targets across browser, smart-tv, and console classes', () => {
    const targets = Object.keys(PLATFORM_PROFILES);
    assert.equal(targets.length, 14);

    for (const targetId of targets) {
      const ctx = createDeviceContext({ targetId });
      assert.equal(ctx.targetId, targetId);
      assert.ok(['browser', 'smart-tv', 'console'].includes(ctx.clientClass));
      assert.equal(typeof ctx.playbackProfile.maxBitrateKbps, 'number');
    }
  });

  it('detects Smart TV and console targets from user agent strings', () => {
    assert.equal(detectTargetPlatform({ userAgent: 'Mozilla/5.0 SMART-TV; Tizen 6.5' }), DeployedDeviceKey.TIZEN);
    assert.equal(detectTargetPlatform({ userAgent: 'Mozilla/5.0 Web0S; Linux/SmartTV' }), DeployedDeviceKey.WEBOS);
    assert.equal(detectTargetPlatform({ userAgent: 'VIDAA/6.0 Hisense' }), DeployedDeviceKey.VIDAA);
    assert.equal(detectTargetPlatform({ userAgent: 'PlayStation 5' }), DeployedDeviceKey.PLAYSTATION);
    assert.equal(detectTargetPlatform({ userAgent: 'Xbox Series X' }), DeployedDeviceKey.XBOX);
    assert.equal(detectTargetPlatform({ userAgent: 'Mozilla/5.0 Macintosh' }), DeployedDeviceKey.DESKTOP_WEB);
  });
});
