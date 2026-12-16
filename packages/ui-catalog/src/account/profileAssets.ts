/** Selectable viewer profile avatar token with display label, glyph, and accent color. */
export interface ProfileAvatarAsset {
  id: string;
  label: string;
  glyph: string;
  color: string;
}

/** Selectable viewer profile theme backdrop defined by a CSS gradient string. */
export interface ProfileBackdropAsset {
  id: string;
  label: string;
  gradient: string;
}

export const PROFILE_AVATARS: ReadonlyArray<ProfileAvatarAsset> = Object.freeze([
  { id: 'avatar-orbit', label: 'Orbit', glyph: 'O', color: '#2563eb' },
  { id: 'avatar-prism', label: 'Prism', glyph: 'P', color: '#7c3aed' },
  { id: 'avatar-pulse', label: 'Pulse', glyph: 'U', color: '#059669' },
  { id: 'avatar-flare', label: 'Flare', glyph: 'F', color: '#d97706' },
  { id: 'avatar-nova', label: 'Nova', glyph: 'N', color: '#dc2626' },
]);

export const PROFILE_BACKDROPS: ReadonlyArray<ProfileBackdropAsset> = Object.freeze([
  { id: 'bg-midnight', label: 'Midnight Slate', gradient: 'linear-gradient(135deg,#0f172a,#1e293b)' },
  { id: 'bg-cobalt', label: 'Deep Cobalt', gradient: 'linear-gradient(135deg,#172554,#1d4ed8)' },
  { id: 'bg-emerald', label: 'Pine Emerald', gradient: 'linear-gradient(135deg,#064e3b,#047857)' },
  { id: 'bg-amber', label: 'Warm Horizon', gradient: 'linear-gradient(135deg,#451a03,#b45309)' },
]);

/** Excess profile quota calculation identifying non-primary profiles eligible for removal. */
export interface ProfileDowngradeSummary {
  overLimit: boolean;
  maxAllowed: number;
  excessCount: number;
  removableIds: string[];
}

/**
 * Computes whether an account exceeds its allowed profile count after
 * downgrading a subscription plan (always preserving the primary profile).
 */
export function computeProfileDowngradePlan(
  profiles: ReadonlyArray<{ id: string; isPrimary?: boolean }>,
  maxAllowed: number,
): ProfileDowngradeSummary {
  const safeMax = Math.max(1, Math.floor(maxAllowed));
  const excessCount = Math.max(0, profiles.length - safeMax);
  const removableIds = profiles
    .filter((p, idx) => !p.isPrimary && idx > 0)
    .map((p) => p.id);
  return {
    overLimit: excessCount > 0,
    maxAllowed: safeMax,
    excessCount,
    removableIds,
  };
}
