import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createEventBus,
  createExperimentEngine,
  createFeatureFlags,
  fnv1aHash,
} from '@openwebclient/core';
import {
  BaseElement,
  isComponentKilled,
  setComponentFeatureFlags,
} from '@openwebclient/ui-kit';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('Real-Time Component Kill-Switches & Multi-Armed Bandit Engine (#24)', () => {
  describe('BaseElement live kill-switches', () => {
    it('should reactively hide/teardown mounted components on live flags:updated and restore cleanly', () => {
      const bus = createEventBus();
      const flags = createFeatureFlags({ defaults: { 'ui.promoRail': true }, eventBus: bus });
      setComponentFeatureFlags(flags, bus);

      const stateChanges: boolean[] = [];
      let paused = false;
      const attrs = new Map<string, string>([['kill-switch-key', 'ui.promoRail']]);

      class TestPromoElement extends BaseElement {
        override hidden = false;
        override getAttribute(name: string): string | null { return attrs.get(name) ?? null; }
        override setAttribute(name: string, val: string): void { attrs.set(name, val); }
        override removeAttribute(name: string): void { attrs.delete(name); }
        override get shadowRoot() {
          return {
            innerHTML: '',
            querySelectorAll: (sel: string) =>
              sel.includes('video')
                ? [{ pause: () => { paused = true; }, removeAttribute: () => {}, load: () => {}, src: 'x.mp4', textTracks: [] }]
                : [],
          } as never;
        }
        protected override onKillSwitchChange(killed: boolean): void { stateChanges.push(killed); }
      }

      try {
        const el = new TestPromoElement();
        el.markMounted();
        assert.equal(el.isKilled(), false);
        assert.equal(isComponentKilled('ui.promoRail'), false);

        // Live remote kill-switch flip -> hides and tears down video immediately (< 50ms)
        flags.setOverride('ui.promoRail', false);
        assert.equal(el.isKilled(), true);
        assert.equal(el.hidden, true);
        assert.equal(attrs.get('data-killed'), 'true');
        assert.equal(paused, true);

        // Re-enable live -> restores cleanly
        flags.setOverride('ui.promoRail', true);
        assert.equal(el.isKilled(), false);
        assert.equal(el.hidden, false);
        assert.equal(attrs.has('data-killed'), false);
        assert.deepEqual(stateChanges, [false, true, false]);

        // Unmount cleans up flag subscription with 0 leaks
        el.disconnectedCallback();
        flags.setOverride('ui.promoRail', false);
        assert.equal(stateChanges.length, 3);
      } finally {
        setComponentFeatureFlags(null, null);
      }
    });
  });

  describe('createExperimentEngine (Deterministic A/B, Thompson Sampling, UCB1, Epsilon-Greedy)', () => {
    it('should assign sticky deterministic A/B buckets and respect killSwitchFlag fallback', () => {
      const bus = createEventBus();
      const flags = createFeatureFlags({ defaults: { 'exp.hero': true }, eventBus: bus });
      const exposures: unknown[] = [];
      bus.on('experiment:exposure', (p) => exposures.push(p));

      const engine = createExperimentEngine({ featureFlags: flags, eventBus: bus });
      engine.registerExperiment({
        id: 'hero-layout',
        algorithm: 'deterministic-ab',
        killSwitchFlag: 'exp.hero',
        arms: [
          { id: 'control', weight: 50, payload: { layout: 'classic' } },
          { id: 'cinema', weight: 50, payload: { layout: 'full-bleed' } },
        ],
      });

      const a1 = engine.assign('hero-layout', 'user-42');
      const a2 = engine.assign('hero-layout', 'user-42');
      assert.equal(a1?.armId, a2?.armId);
      assert.equal(exposures.length, 1); // deduplicated exposure
      assert.equal(fnv1aHash('abc'), fnv1aHash('abc'));

      // Kill-switch forces control arm [0]
      flags.setOverride('exp.hero', false);
      const killed = engine.assign('hero-layout', 'user-42');
      assert.equal(killed?.armId, 'control');
      assert.equal(killed?.killed, true);
    });

    it('should converge Thompson Sampling & UCB1 & Epsilon-Greedy toward the higher-reward arm', () => {
      const rng = createSeededRng(1337);
      const engine = createExperimentEngine({ rng });

      engine.registerExperiment({
        id: 'startup-abr',
        algorithm: 'thompson-sampling',
        minExplorationFloor: 0.05,
        arms: [
          { id: 'arm-low' },
          { id: 'arm-high' },
        ],
      });

      for (let i = 0; i < 160; i += 1) {
        const picked = engine.assign('startup-abr', `s-${i}`)!;
        const reward = picked.armId === 'arm-high' ? (rng() < 0.75 ? 1 : 0) : (rng() < 0.15 ? 1 : 0);
        engine.recordReward('startup-abr', picked.armId, reward);
      }

      const stats = engine.getArmStats('startup-abr');
      const low = stats.find((s) => s.id === 'arm-low')!;
      const high = stats.find((s) => s.id === 'arm-high')!;
      assert.ok(high.impressions > low.impressions * 2, `Expected arm-high (${high.impressions}) >> arm-low (${low.impressions})`);

      // Verify UCB1 + syncPriors + epsilon-greedy paths
      engine.registerExperiment({
        id: 'ucb-test',
        algorithm: 'ucb1',
        minExplorationFloor: 0,
        arms: [{ id: 'a' }, { id: 'b' }],
      });
      assert.equal(engine.assign('ucb-test', 'u1')?.armId, 'a');
      assert.equal(engine.assign('ucb-test', 'u2')?.armId, 'b');
      assert.equal(engine.syncPriors('ucb-test', [{ id: 'a', impressions: 100, rewards: 90 }, { id: 'b', impressions: 100, rewards: 10 }]), true);
      assert.equal(engine.assign('ucb-test', 'u3')?.armId, 'a');

      engine.registerExperiment({
        id: 'eps-test',
        algorithm: 'epsilon-greedy',
        epsilon: 0,
        minExplorationFloor: 0,
        arms: [{ id: 'x', impressions: 10, rewards: 2 }, { id: 'y', impressions: 10, rewards: 9 }],
      });
      assert.equal(engine.assign('eps-test', 'u1')?.armId, 'y');
    });
  });
});
