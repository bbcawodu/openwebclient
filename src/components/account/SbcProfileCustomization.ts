import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';
import {
  PROFILE_AVATARS,
  PROFILE_BACKDROPS,
  computeProfileDowngradePlan,
} from './profileAssets.ts';

export interface ProfileCustomizationConfig {
  mode: 'customize' | 'welcome' | 'downgrade';
  profileId?: string;
  profileName?: string;
  avatarId?: string;
  backdropId?: string;
  profiles?: ReadonlyArray<{ id: string; name: string; isPrimary?: boolean }>;
  maxAllowedProfiles?: number;
}

export class SbcProfileCustomization extends BaseElement {
  private _config: ProfileCustomizationConfig = { mode: 'customize' };
  private _pendingDeleteConfirm = false;

  set config(value: ProfileCustomizationConfig | null | undefined) {
    this._config = value && value.mode ? value : { mode: 'customize' };
    this._pendingDeleteConfirm = false;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const cfg = this._config;
    const selectedAvatar = cfg.avatarId || PROFILE_AVATARS[0]?.id || 'avatar-orbit';
    const selectedBackdrop = cfg.backdropId || PROFILE_BACKDROPS[0]?.id || 'bg-midnight';

    let bodyHtml = '';
    if (cfg.mode === 'welcome') {
      bodyHtml = `<h3>Welcome, ${escapeHtml(cfg.profileName || 'Viewer')}</h3>
        <p>Your profile is ready with personalized recommendations and watch history.</p>
        <button type="button" data-action="continue-welcome">Start Watching</button>`;
    } else if (cfg.mode === 'downgrade') {
      const profiles = cfg.profiles ?? [];
      const plan = computeProfileDowngradePlan(profiles, cfg.maxAllowedProfiles ?? 1);
      bodyHtml = `<h3>Plan Downgrade: Remove ${plan.excessCount} Profile(s)</h3>
        <p>Your new plan allows up to ${plan.maxAllowed} profile(s). Select extra profiles to remove:</p>
        <div class="list">
          ${profiles
            .map((p) => {
              const canPrune = plan.removableIds.includes(p.id);
              return `<div class="row">
                <span>${escapeHtml(p.name)}${p.isPrimary ? ' (Primary)' : ''}</span>
                ${canPrune ? `<button type="button" class="danger" data-prune="${escapeHtml(p.id)}">Remove</button>` : '<span class="muted">Kept</span>'}
              </div>`;
            })
            .join('')}
        </div>`;
    } else {
      bodyHtml = `<h3>Customize Profile: ${escapeHtml(cfg.profileName || 'Profile')}</h3>
        <div class="label">Avatar</div>
        <div class="chips">${PROFILE_AVATARS.map((a) => `<button type="button" class="chip ${a.id === selectedAvatar ? 'active' : ''}" data-avatar="${escapeHtml(a.id)}" style="background:${a.color};">${escapeHtml(a.label)}</button>`).join('')}</div>
        <div class="label">Background Theme</div>
        <div class="chips">${PROFILE_BACKDROPS.map((b) => `<button type="button" class="chip ${b.id === selectedBackdrop ? 'active' : ''}" data-backdrop="${escapeHtml(b.id)}" style="background:${b.gradient};">${escapeHtml(b.label)}</button>`).join('')}</div>
        <div class="actions">
          <button type="button" data-action="save">Save Profile</button>
          ${
            this._pendingDeleteConfirm
              ? `<button type="button" class="danger" data-action="confirm-delete">Confirm Delete</button>
                 <button type="button" class="muted-btn" data-action="cancel-delete">Cancel</button>`
              : `<button type="button" class="danger" data-action="request-delete">Delete Profile</button>`
          }
        </div>`;
    }

    root.innerHTML = `
      <style>
        .panel { background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem; max-width:540px; color:#f8fafc; font-family:system-ui,sans-serif; display:grid; gap:0.75rem; }
        h3 { margin:0; } p { margin:0; color:#cbd5e1; }
        .label { font-size:0.8rem; color:#94a3b8; font-weight:700; text-transform:uppercase; }
        .chips, .actions { display:flex; gap:0.5rem; flex-wrap:wrap; }
        .list { display:grid; gap:0.45rem; }
        .row { display:flex; justify-content:space-between; align-items:center; background:#1e293b; padding:0.5rem 0.75rem; border-radius:8px; }
        button { padding:0.45rem 0.85rem; border-radius:6px; border:none; background:#2563eb; color:#fff; font-weight:600; cursor:pointer; }
        .chip.active { outline:2px solid #38bdf8; outline-offset:2px; }
        .danger { background:#dc2626; } .muted-btn { background:#334155; } .muted { color:#94a3b8; font-size:0.82rem; }
      </style>
      <section class="panel">${bodyHtml}</section>
    `;

    root.querySelectorAll('button[data-avatar]').forEach((b) =>
      b.addEventListener('click', () => {
        this._config = { ...this._config, avatarId: b.getAttribute('data-avatar') || selectedAvatar };
        this.render();
      }),
    );
    root.querySelectorAll('button[data-backdrop]').forEach((b) =>
      b.addEventListener('click', () => {
        this._config = { ...this._config, backdropId: b.getAttribute('data-backdrop') || selectedBackdrop };
        this.render();
      }),
    );
    root.querySelector('button[data-action="save"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-profile-customize', {
        action: 'save', profileId: cfg.profileId, avatarId: selectedAvatar, backdropId: selectedBackdrop,
      });
    });
    root.querySelector('button[data-action="request-delete"]')?.addEventListener('click', () => {
      this._pendingDeleteConfirm = true;
      this.render();
    });
    root.querySelector('button[data-action="cancel-delete"]')?.addEventListener('click', () => {
      this._pendingDeleteConfirm = false;
      this.render();
    });
    root.querySelector('button[data-action="confirm-delete"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-profile-customize', { action: 'delete', profileId: cfg.profileId });
    });
    root.querySelector('button[data-action="continue-welcome"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-profile-customize', { action: 'welcome-complete', profileId: cfg.profileId });
    });
    root.querySelectorAll('button[data-prune]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-profile-customize', { action: 'downgrade-prune', profileId: b.getAttribute('data-prune') });
      }),
    );
  }
}
