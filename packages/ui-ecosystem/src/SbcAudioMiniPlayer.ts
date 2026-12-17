import type { AudioQueueState } from '@openwebclient/media-core/audioQueue';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

export class SbcAudioMiniPlayer extends BaseElement {
  private _state: Partial<AudioQueueState> = {
    currentTrack: null,
    playing: false,
    shuffle: false,
    repeat: 'off',
  };

  set queueState(val: Partial<AudioQueueState> | null | undefined) {
    this._state = val || { currentTrack: null, playing: false, shuffle: false, repeat: 'off' };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const st = this._state || {};
    if (!st.currentTrack) {
      root.innerHTML = '';
      return;
    }

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.bar{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:10px;padding:.65rem .9rem;display:flex;justify-content:space-between;align-items:center;gap:.75rem;flex-wrap:wrap;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.sub{color:var(--sbc-text-muted);font-size:.78rem}
.controls{display:flex;gap:.4rem}
button{padding:.35rem .6rem;border-radius:6px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-size:.8rem;font-weight:600}
</style><div class="bar"><div><strong>${escapeHtml(st.currentTrack.title)}</strong><div class="sub">${escapeHtml(st.currentTrack.artist || 'Audio Queue')}</div></div><div class="controls"><button type="button" data-cmd="prev">Prev</button><button type="button" data-cmd="toggle-play">${st.playing ? 'Pause' : 'Play'}</button><button type="button" data-cmd="next">Next</button><button type="button" data-cmd="shuffle">Shuffle: ${st.shuffle ? 'On' : 'Off'}</button><button type="button" data-cmd="repeat">Repeat: ${escapeHtml(st.repeat || 'off')}</button></div></div>`;

    root.querySelectorAll('button[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-audio-action', { command: btn.getAttribute('data-cmd') });
      });
    });
  }
}
