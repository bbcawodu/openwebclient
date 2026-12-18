import type { EventBus, FeatureFlags } from '../types.ts';

/** Supported experiment allocation algorithms for A/B testing and multi-armed bandits. */
export type BanditAlgorithm =
  | 'deterministic-ab'
  | 'thompson-sampling'
  | 'ucb1'
  | 'epsilon-greedy';

/** Single experiment variant arm with optional static weight and bandit reward priors. */
export interface ExperimentArmConfig {
  readonly id: string;
  readonly weight?: number;
  readonly alpha?: number;
  readonly beta?: number;
  readonly impressions?: number;
  readonly rewards?: number;
  readonly payload?: Record<string, unknown>;
}

/** Configuration contract for registering an A/B test or multi-armed bandit experiment. */
export interface ExperimentDefinition {
  readonly id: string;
  readonly algorithm: BanditAlgorithm;
  readonly arms: readonly ExperimentArmConfig[];
  readonly epsilon?: number;
  readonly ucbExplorationC?: number;
  readonly minExplorationFloor?: number;
  readonly killSwitchFlag?: string;
}

/** Mutable runtime impression and reward counters tracked per experiment arm. */
export interface ExperimentArmStats {
  readonly id: string;
  readonly impressions: number;
  readonly rewards: number;
  readonly alpha: number;
  readonly beta: number;
  readonly meanReward: number;
}

/** Evaluated arm assignment returned by `ExperimentEngine.assign()`. */
export interface ExperimentAssignment {
  readonly experimentId: string;
  readonly armId: string;
  readonly algorithm: BanditAlgorithm;
  readonly killed: boolean;
  readonly payload: Readonly<Record<string, unknown>>;
}

/** Options configuring `createExperimentEngine`. */
export interface ExperimentEngineOptions {
  readonly featureFlags?: Pick<FeatureFlags, 'isEnabled'> | null;
  readonly eventBus?: EventBus | null;
  readonly rng?: () => number;
}

/** Multi-armed bandit & deterministic A/B experimentation engine with exposure/reward telemetry. */
export interface ExperimentEngine {
  registerExperiment(definition: ExperimentDefinition): void;
  assign(experimentId: string, subjectId: string): ExperimentAssignment | null;
  recordReward(experimentId: string, armId: string, reward?: number): boolean;
  syncPriors(experimentId: string, priors: readonly Pick<ExperimentArmConfig, 'id' | 'impressions' | 'rewards' | 'alpha' | 'beta'>[]): boolean;
  getArmStats(experimentId: string): readonly ExperimentArmStats[];
}
