import type { AudioQueueState } from '@openwebclient/media-core/audioQueue';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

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

    root.innerHTML = `
      <style>
        .bar { background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 0.65rem 0.9rem; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; font-family: system-ui, sans-serif; color: #f8fafc; }
        .sub { color: #94a3b8; font-size: 0.78rem; }
        .controls { display: flex; gap: 0.4rem; }
        button { padding: 0.35rem 0.6rem; border-radius: 5px; border: 1px solid #475569; background: #1e293b; color: #f8fafc; cursor: pointer; font-size: 0.8rem; }
      </style>
      <div class="bar">
        <div>
          <strong>${escapeHtml(st.currentTrack.title)}</strong>
          <div class="sub">${escapeHtml(st.currentTrack.artist || 'Audio Queue')}</div>
        </div>
        <div class="controls">
          <button type="button" data-cmd="prev">Prev</button>
          <button type="button" data-cmd="toggle-play">${st.playing ? 'Pause' : 'Play'}</button>
          <button type="button" data-cmd="next">Next</button>
          <button type="button" data-cmd="shuffle">Shuffle: ${st.shuffle ? 'On' : 'Off'}</button>
          <button type="button" data-cmd="repeat">Repeat: ${escapeHtml(st.repeat || 'off')}</button>
        </div>
      </div>
    `;

    root.querySelectorAll('button[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-audio-action', { command: btn.getAttribute('data-cmd') });
      });
    });
  }
}
