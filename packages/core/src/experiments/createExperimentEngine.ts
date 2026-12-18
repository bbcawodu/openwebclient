import { selectBanditArm, type MutableArmState } from './banditMath.ts';
import type {
  ExperimentArmConfig,
  ExperimentArmStats,
  ExperimentAssignment,
  ExperimentDefinition,
  ExperimentEngine,
  ExperimentEngineOptions,
} from './types.ts';

interface RegisteredExperiment {
  readonly def: ExperimentDefinition;
  readonly arms: MutableArmState[];
}

function buildArmState(cfg: ExperimentArmConfig): MutableArmState {
  const impressions = Math.max(0, Number(cfg.impressions ?? 0));
  const rewards = Math.max(0, Number(cfg.rewards ?? 0));
  const alpha = Math.max(0.01, Number(cfg.alpha ?? 1 + rewards));
  const beta = Math.max(0.01, Number(cfg.beta ?? 1 + Math.max(0, impressions - rewards)));

  return { config: cfg, impressions, rewards, alpha, beta };
}

/**
 * Creates a deterministic A/B & multi-armed bandit (Thompson Sampling, UCB1, Epsilon-Greedy)
 * experimentation engine with kill-switch fallback and deduplicated exposure/reward telemetry.
 */
export function createExperimentEngine(options: ExperimentEngineOptions = {}): ExperimentEngine {
  const { featureFlags = null, eventBus = null, rng = Math.random } = options;
  const experiments = new Map<string, RegisteredExperiment>();
  const exposedKeys = new Set<string>();

  function registerExperiment(definition: ExperimentDefinition): void {
    if (!definition?.id || !Array.isArray(definition.arms) || definition.arms.length === 0) {
      throw new TypeError('registerExperiment requires an id and at least one arm.');
    }

    experiments.set(definition.id, {
      def: definition,
      arms: definition.arms.map(buildArmState),
    });
  }

  function assign(experimentId: string, subjectId: string): ExperimentAssignment | null {
    const entry = experiments.get(experimentId);
    if (!entry) return null;

    const killFlag = entry.def.killSwitchFlag;
    const killed = Boolean(killFlag && featureFlags && !featureFlags.isEnabled(killFlag, true));
    const chosen = killed
      ? entry.arms[0]!
      : selectBanditArm(entry.def, subjectId, entry.arms, rng);

    if (!killed) chosen.impressions += 1;

    const assignment: ExperimentAssignment = Object.freeze({
      experimentId,
      armId: chosen.config.id,
      algorithm: entry.def.algorithm,
      killed,
      payload: Object.freeze({ ...(chosen.config.payload ?? {}) }),
    });

    const dedupeKey = `${experimentId}:${subjectId}:${chosen.config.id}:${killed ? '1' : '0'}`;
    if (!exposedKeys.has(dedupeKey)) {
      exposedKeys.add(dedupeKey);
      eventBus?.emit('experiment:exposure', {
        experimentId,
        subjectId,
        armId: chosen.config.id,
        algorithm: entry.def.algorithm,
        killed,
      });
    }

    return assignment;
  }

  function recordReward(experimentId: string, armId: string, reward = 1): boolean {
    const entry = experiments.get(experimentId);
    const arm = entry?.arms.find((a) => a.config.id === armId);
    if (!arm) return false;

    const bounded = Math.max(0, Math.min(1, Number.isFinite(reward) ? reward : 0));
    arm.rewards += bounded;
    arm.alpha += bounded;
    arm.beta += 1 - bounded;

    eventBus?.emit('experiment:reward', { experimentId, armId, reward: bounded });
    return true;
  }

  function syncPriors(
    experimentId: string,
    priors: readonly Pick<ExperimentArmConfig, 'id' | 'impressions' | 'rewards' | 'alpha' | 'beta'>[],
  ): boolean {
    const entry = experiments.get(experimentId);
    if (!entry) return false;

    for (const prior of priors) {
      const arm = entry.arms.find((a) => a.config.id === prior.id);
      if (!arm) continue;

      if (typeof prior.impressions === 'number') arm.impressions = Math.max(0, prior.impressions);
      if (typeof prior.rewards === 'number') arm.rewards = Math.max(0, prior.rewards);
      if (typeof prior.alpha === 'number') arm.alpha = Math.max(0.01, prior.alpha);
      if (typeof prior.beta === 'number') arm.beta = Math.max(0.01, prior.beta);
    }

    return true;
  }

  function getArmStats(experimentId: string): readonly ExperimentArmStats[] {
    const entry = experiments.get(experimentId);
    if (!entry) return Object.freeze([]);

    return Object.freeze(
      entry.arms.map((a) =>
        Object.freeze({
          id: a.config.id,
          impressions: a.impressions,
          rewards: a.rewards,
          alpha: Number(a.alpha.toFixed(4)),
          beta: Number(a.beta.toFixed(4)),
          meanReward: a.impressions > 0 ? Number((a.rewards / a.impressions).toFixed(4)) : 0,
        }),
      ),
    );
  }

  return Object.freeze({ registerExperiment, assign, recordReward, syncPriors, getArmStats });
}
