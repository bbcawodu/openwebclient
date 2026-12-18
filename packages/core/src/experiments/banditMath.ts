import type { ExperimentArmConfig, ExperimentDefinition } from './types.ts';

/** Mutable per-arm posterior/reward state tracked internally by the bandit allocator. */
export interface MutableArmState {
  readonly config: ExperimentArmConfig;
  impressions: number;
  rewards: number;
  alpha: number;
  beta: number;
}

/** Deterministic 32-bit FNV-1a hash used for sticky A/B bucketing across sessions. */
export function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }

  return hash >>> 0;
}

/** Selects an arm deterministically by normalized weight using FNV-1a bucketing. */
export function selectDeterministicArm(
  experimentId: string,
  subjectId: string,
  arms: readonly MutableArmState[],
): MutableArmState {
  const weights = arms.map((a) => (typeof a.config.weight === 'number' && a.config.weight > 0 ? a.config.weight : 1));
  const total = weights.reduce((sum, w) => sum + w, 0);
  const bucket = (fnv1aHash(`${experimentId}:${subjectId}`) / 0x100000000) * total;

  let cursor = 0;
  for (let i = 0; i < arms.length; i += 1) {
    cursor += weights[i] ?? 1;
    if (bucket < cursor) return arms[i]!;
  }

  return arms[arms.length - 1]!;
}

function sampleStandardNormal(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function sampleGamma(shape: number, rng: () => number): number {
  if (shape < 1) {
    const u = Math.max(1e-12, rng());
    return sampleGamma(shape + 1, rng) * Math.pow(u, 1 / shape);
  }

  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);

  for (let attempt = 0; attempt < 32; attempt += 1) {
    const x = sampleStandardNormal(rng);
    const v = Math.pow(1 + c * x, 3);
    if (v <= 0) continue;

    const u = Math.max(1e-12, rng());
    if (u < 1 - 0.0331 * Math.pow(x, 4)) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }

  return Math.max(1e-6, shape);
}

/** Draws a sample from `Beta(alpha, beta)` via Marsaglia-Tsang Gamma ratio for Thompson Sampling. */
export function sampleBeta(alpha: number, beta: number, rng: () => number): number {
  const x = sampleGamma(Math.max(0.01, alpha), rng);
  const y = sampleGamma(Math.max(0.01, beta), rng);
  return x / (x + y);
}

/** Chooses an experiment arm according to the configured A/B or multi-armed bandit strategy. */
export function selectBanditArm(
  def: ExperimentDefinition,
  subjectId: string,
  arms: readonly MutableArmState[],
  rng: () => number,
): MutableArmState {
  if (arms.length === 1 || def.algorithm === 'deterministic-ab') {
    return selectDeterministicArm(def.id, subjectId, arms);
  }

  const floor = Math.max(0, Math.min(0.5, def.minExplorationFloor ?? 0.05));
  if (floor > 0 && rng() < floor) {
    return arms[Math.floor(rng() * arms.length) % arms.length]!;
  }

  if (def.algorithm === 'epsilon-greedy') {
    const eps = Math.max(0, Math.min(1, def.epsilon ?? 0.1));
    if (rng() < eps) return arms[Math.floor(rng() * arms.length) % arms.length]!;

    return arms.reduce((best, cur) => {
      const bestMean = best.impressions > 0 ? best.rewards / best.impressions : 0;
      const curMean = cur.impressions > 0 ? cur.rewards / cur.impressions : 0;
      return curMean > bestMean ? cur : best;
    });
  }

  if (def.algorithm === 'ucb1') {
    const totalImpressions = arms.reduce((sum, a) => sum + a.impressions, 0);
    const unplayed = arms.find((a) => a.impressions === 0);
    if (unplayed) return unplayed;

    const c = def.ucbExplorationC ?? Math.SQRT2;
    return arms.reduce((best, cur) => {
      const score = (a: MutableArmState) =>
        a.rewards / a.impressions + c * Math.sqrt(Math.log(totalImpressions + 1) / a.impressions);
      return score(cur) > score(best) ? cur : best;
    });
  }

  // Default: Beta-Bernoulli Thompson Sampling
  let bestArm = arms[0]!;
  let bestDraw = -1;
  for (const arm of arms) {
    const draw = sampleBeta(arm.alpha, arm.beta, rng);
    if (draw > bestDraw) {
      bestDraw = draw;
      bestArm = arm;
    }
  }

  return bestArm;
}
