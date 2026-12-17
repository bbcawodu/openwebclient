import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';
import type { SbcAvatarPicker } from './SbcAvatarPicker.ts';
import type { SbcBackdropPicker } from './SbcBackdropPicker.ts';
import {
  PROFILE_AVATARS,
  PROFILE_BACKDROPS,
  computeProfileDowngradePlan,
} from './profileAssets.ts';

/** Mode and profile data controlling `SbcProfileCustomization` (customize, welcome, or downgrade). */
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
        <sbc-avatar-picker id="avatar-picker"></sbc-avatar-picker>
        <div class="label">Background Theme</div>
        <sbc-backdrop-picker id="backdrop-picker"></sbc-backdrop-picker>
        <div class="actions">
          <button type="button" data-action="save">Save Profile</button>
          ${this._pendingDeleteConfirm ? '' : '<button type="button" class="danger" data-action="request-delete">Delete Profile</button>'}
        </div>
        ${
          this._pendingDeleteConfirm
            ? '<sbc-confirm-dialog id="delete-confirm" prompt="Permanently delete this profile?" confirm-label="Confirm Delete" tone="danger"></sbc-confirm-dialog>'
            : ''
        }`;
    }

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.panel{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border-strong);border-radius:12px;padding:1.25rem;max-width:540px;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.75rem}
h3,p{margin:0}p{color:var(--sbc-text-secondary)}
.label{font-size:.8rem;color:var(--sbc-text-muted);font-weight:700;text-transform:uppercase}
.actions{display:flex;gap:.5rem;flex-wrap:wrap}
.list{display:grid;gap:.45rem}
.row{display:flex;justify-content:space-between;align-items:center;background:var(--sbc-surface-deep);padding:.5rem .75rem;border-radius:8px}
button{padding:.45rem .85rem;border-radius:8px;border:none;background:var(--sbc-primary,#e50914);color:var(--sbc-on-primary,#fff);font-weight:700;cursor:pointer}
.danger{background:var(--sbc-danger,#dc2626)}.muted{color:var(--sbc-text-muted);font-size:.82rem}
</style><section class="panel">${bodyHtml}</section>`;

    const avPicker = root.querySelector('#avatar-picker') as SbcAvatarPicker | null;
    if (avPicker) {
      avPicker.selectedId = selectedAvatar;
      avPicker.addEventListener('sbc-avatar-select', (e) => {
        const next = (e as CustomEvent<{ avatarId?: string }>).detail?.avatarId;
        if (next) this._config = { ...this._config, avatarId: next };
      });
    }

    const bgPicker = root.querySelector('#backdrop-picker') as SbcBackdropPicker | null;
    if (bgPicker) {
      bgPicker.selectedId = selectedBackdrop;
      bgPicker.addEventListener('sbc-backdrop-select', (e) => {
        const next = (e as CustomEvent<{ backdropId?: string }>).detail?.backdropId;
        if (next) this._config = { ...this._config, backdropId: next };
      });
    }

    const delConfirm = root.querySelector('#delete-confirm');
    delConfirm?.addEventListener('sbc-confirm', () => {
      emitComponentEvent(this, 'sbc-profile-customize', { action: 'delete', profileId: cfg.profileId });
    });
    delConfirm?.addEventListener('sbc-cancel', () => {
      this._pendingDeleteConfirm = false;
      this.render();
    });

    root.querySelector('button[data-action="save"]')?.addEventListener('click', () => {
      emitComponentEvent(this, 'sbc-profile-customize', {
        action: 'save', profileId: cfg.profileId, avatarId: this._config.avatarId || selectedAvatar,
        backdropId: this._config.backdropId || selectedBackdrop,
      });
    });
    root.querySelector('button[data-action="request-delete"]')?.addEventListener('click', () => {
      this._pendingDeleteConfirm = true;
      this.render();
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
