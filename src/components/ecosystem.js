import { escapeHtml } from './primitives.js';

const BaseElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

export class SbcLiveTvGuide extends BaseElement {
  set channels(list) {
    this._channels = Array.isArray(list) ? list : [];
    this.render();
  }

  set programs(list) {
    this._programs = Array.isArray(list) ? list : [];
    this.render();
  }

  set timers(list) {
    this._timers = Array.isArray(list) ? list : [];
    this.render();
  }

  set supportsDvr(flag) {
    this._supportsDvr = Boolean(flag);
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const channels = this._channels || [];
    const programs = this._programs || [];
    const timers = this._timers || [];

    root.innerHTML = `
      <style>
        .wrap { display: grid; gap: 0.75rem; font-family: system-ui, sans-serif; color: #f8fafc; }
        .row {
          background: #0f172a; border: 1px solid #334155; border-radius: 8px;
          padding: 0.75rem; display: grid; gap: 0.5rem;
        }
        .head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
        .progs { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        .prog {
          background: #1e293b; border: 1px solid #334155; border-radius: 6px;
          padding: 0.45rem 0.65rem; font-size: 0.82rem; display: flex; gap: 0.5rem; align-items: center;
        }
        button {
          padding: 0.35rem 0.65rem; border-radius: 5px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600; font-size: 0.8rem;
        }
        button.tune { background: #dc2626; border-color: #ef4444; }
      </style>
      <div class="wrap">
        ${channels
          .map((ch) => {
            const chProgs = programs.filter((p) => p.channelId === ch.id);
            return `
              <div class="row">
                <div class="head">
                  <strong>${escapeHtml(ch.title)}</strong>
                  <button type="button" class="tune" data-action="tune" data-channel="${escapeHtml(ch.id)}">Tune Live</button>
                </div>
                <div class="progs">
                  ${chProgs
                    .map(
                      (p) => `
                        <div class="prog">
                          <span>${escapeHtml(p.title)}</span>
                          ${
                            this._supportsDvr
                              ? `<button type="button" data-action="record" data-program="${escapeHtml(p.id)}" data-channel="${escapeHtml(ch.id)}" data-name="${escapeHtml(p.title)}">Record</button>`
                              : ''
                          }
                        </div>
                      `,
                    )
                    .join('')}
                </div>
              </div>
            `;
          })
          .join('')}
        ${
          timers.length > 0
            ? `<div class="row"><strong>Scheduled DVR Timers (${timers.length})</strong>${timers
                .map((t) => `<div>${escapeHtml(t.name)} — ${escapeHtml(t.status || 'Scheduled')}</div>`)
                .join('')}</div>`
            : ''
        }
      </div>
    `;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-livetv-action', {
            bubbles: true,
            composed: true,
            detail: {
              action: btn.getAttribute('data-action'),
              channelId: btn.getAttribute('data-channel'),
              programId: btn.getAttribute('data-program'),
              name: btn.getAttribute('data-name'),
            },
          }),
        );
      });
    });
  }
}

export class SbcSyncPlayPanel extends BaseElement {
  set syncState(val) {
    this._state = val || { supported: false, activeGroup: null, groups: [] };
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const st = this._state || { supported: false, activeGroup: null, groups: [] };

    root.innerHTML = `
      <style>
        .box {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.7rem;
        }
        .row { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
        button {
          padding: 0.45rem 0.75rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-weight: 600;
        }
        button.primary { background: #2563eb; border-color: #3b82f6; }
        .muted { color: #94a3b8; font-size: 0.85rem; }
      </style>
      <div class="box">
        <strong>SyncPlay Watch Party</strong>
        ${
          !st.supported
            ? '<div class="muted">Not supported by the currently injected backend adapter.</div>'
            : st.activeGroup
              ? `
                <div>Active Room: <strong>${escapeHtml(st.activeGroup.name)}</strong> (${escapeHtml(st.activeGroup.state)} @ ${st.activeGroup.positionSec || 0}s)</div>
                <div class="muted">Members: ${escapeHtml((st.activeGroup.members || []).join(', '))}</div>
                <div class="row">
                  <button type="button" class="primary" data-action="play">Sync Play</button>
                  <button type="button" data-action="pause">Sync Pause</button>
                  <button type="button" data-action="leave">Leave Room</button>
                </div>
              `
              : `
                <div class="row">
                  <button type="button" class="primary" data-action="create">Create Watch Party</button>
                </div>
                <div class="row">
                  ${(st.groups || [])
                    .map(
                      (g) =>
                        `<button type="button" data-action="join" data-group="${escapeHtml(g.id)}">Join "${escapeHtml(g.name)}" (${(g.members || []).length})</button>`,
                    )
                    .join('')}
                </div>
              `
        }
      </div>
    `;

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-syncplay-action', {
            bubbles: true,
            composed: true,
            detail: {
              action: btn.getAttribute('data-action'),
              groupId: btn.getAttribute('data-group'),
            },
          }),
        );
      });
    });
  }
}

export class SbcAudioMiniPlayer extends BaseElement {
  set queueState(val) {
    this._state = val || { currentTrack: null, playing: false, shuffle: false, repeat: 'off' };
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const st = this._state || {};
    if (!st.currentTrack) {
      root.innerHTML = '';
      return;
    }

    root.innerHTML = `
      <style>
        .bar {
          background: #0f172a; border: 1px solid #334155; border-radius: 8px;
          padding: 0.65rem 0.9rem; display: flex; justify-content: space-between;
          align-items: center; gap: 0.75rem; flex-wrap: wrap;
          font-family: system-ui, sans-serif; color: #f8fafc;
        }
        .sub { color: #94a3b8; font-size: 0.78rem; }
        .controls { display: flex; gap: 0.4rem; }
        button {
          padding: 0.35rem 0.6rem; border-radius: 5px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer; font-size: 0.8rem;
        }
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
        this.dispatchEvent(
          new CustomEvent('sbc-audio-action', {
            bubbles: true,
            composed: true,
            detail: { command: btn.getAttribute('data-cmd') },
          }),
        );
      });
    });
  }
}

export class SbcDownloadsPanel extends BaseElement {
  set downloads(list) {
    this._list = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const list = this._list || [];

    root.innerHTML = `
      <style>
        .box {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.5rem;
        }
        .item {
          display: flex; justify-content: space-between; align-items: center;
          background: #1e293b; padding: 0.5rem 0.7rem; border-radius: 6px;
        }
        button {
          padding: 0.3rem 0.6rem; border-radius: 5px; border: 1px solid #475569;
          background: #0f172a; color: #f8fafc; cursor: pointer;
        }
        .muted { color: #94a3b8; font-size: 0.85rem; }
      </style>
      <div class="box">
        <strong>Offline Downloads (${list.length})</strong>
        ${
          list.length === 0
            ? '<div class="muted">No items queued for offline playback.</div>'
            : list
                .map(
                  (d) =>
                    `<div class="item"><span>${escapeHtml(d.title)} (${d.progressPct || 100}% · expires ${d.expiresInHours}h)</span><button type="button" data-id="${escapeHtml(d.id)}">Remove</button></div>`,
                )
                .join('')
        }
      </div>
    `;

    root.querySelectorAll('button[data-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-download-action', {
            bubbles: true,
            composed: true,
            detail: { action: 'remove', itemId: btn.getAttribute('data-id') },
          }),
        );
      });
    });
  }
}

export class SbcCastPicker extends BaseElement {
  set castState(val) {
    this._state = val || { supported: false, selectedSessionId: null, sessions: [] };
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const st = this._state || { supported: false, sessions: [] };

    root.innerHTML = `
      <style>
        .box {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.6rem;
        }
        .row { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        button {
          padding: 0.45rem 0.75rem; border-radius: 6px; border: 1px solid #475569;
          background: #1e293b; color: #f8fafc; cursor: pointer;
        }
        button.active { border-color: #38bdf8; background: #1e3a8a; }
        .muted { color: #94a3b8; font-size: 0.85rem; }
      </style>
      <div class="box">
        <strong>Remote Cast &amp; Companion Sessions</strong>
        ${
          !st.supported
            ? '<div class="muted">Remote casting is not supported by the active backend adapter.</div>'
            : `<div class="row">
                ${(st.sessions || [])
                  .map(
                    (s) =>
                      `<button type="button" class="${s.id === st.selectedSessionId ? 'active' : ''}" data-session="${escapeHtml(s.id)}">${escapeHtml(s.deviceName)}${s.nowPlaying ? ` [Playing: ${escapeHtml(s.nowPlaying)}]` : ''}</button>`,
                  )
                  .join('')}
              </div>`
        }
      </div>
    `;

    root.querySelectorAll('button[data-session]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-cast-action', {
            bubbles: true,
            composed: true,
            detail: { action: 'select', sessionId: btn.getAttribute('data-session') },
          }),
        );
      });
    });
  }
}

export class SbcSubtitlePreviewer extends BaseElement {
  set subtitleStyle(val) {
    this._style = val || { fontSize: 'medium', backgroundOpacity: 0.75, edgeStyle: 'drop-shadow' };
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const st = this._style || { fontSize: 'medium', backgroundOpacity: 0.75, edgeStyle: 'drop-shadow' };
    const sizePx = st.fontSize === 'large' ? '1.2rem' : st.fontSize === 'small' ? '0.8rem' : '0.98rem';

    root.innerHTML = `
      <style>
        .box {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.65rem;
        }
        .preview {
          background: #020617; border-radius: 6px; padding: 1rem; text-align: center;
        }
        .caption {
          display: inline-block; padding: 0.25rem 0.6rem; border-radius: 4px;
          font-size: ${sizePx};
          background: rgba(0, 0, 0, ${Number(st.backgroundOpacity ?? 0.75)});
          text-shadow: ${st.edgeStyle === 'drop-shadow' ? '1px 1px 2px #000' : 'none'};
        }
        .controls { display: flex; gap: 0.65rem; flex-wrap: wrap; }
        select { background: #1e293b; color: #f8fafc; border: 1px solid #475569; border-radius: 5px; padding: 0.3rem; }
      </style>
      <div class="box">
        <strong>Subtitle &amp; Closed Caption Previewer</strong>
        <div class="preview"><span class="caption">Sample Closed Caption Text (CC)</span></div>
        <div class="controls">
          <label>Size:
            <select data-prop="fontSize">
              <option value="small" ${st.fontSize === 'small' ? 'selected' : ''}>Small</option>
              <option value="medium" ${st.fontSize === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="large" ${st.fontSize === 'large' ? 'selected' : ''}>Large</option>
            </select>
          </label>
          <label>Edge:
            <select data-prop="edgeStyle">
              <option value="drop-shadow" ${st.edgeStyle === 'drop-shadow' ? 'selected' : ''}>Drop Shadow</option>
              <option value="none" ${st.edgeStyle === 'none' ? 'selected' : ''}>None</option>
            </select>
          </label>
        </div>
      </div>
    `;

    root.querySelectorAll('select[data-prop]').forEach((sel) => {
      sel.addEventListener('change', () => {
        this.dispatchEvent(
          new CustomEvent('sbc-subtitle-style-change', {
            bubbles: true,
            composed: true,
            detail: { [sel.getAttribute('data-prop')]: sel.value },
          }),
        );
      });
    });
  }
}

export class SbcAdminDashboard extends BaseElement {
  set serverInfo(val) {
    this._info = val || null;
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this.attachShadow) return;
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const info = this._info;

    root.innerHTML = `
      <style>
        .box {
          background: #0f172a; border: 1px solid #334155; border-radius: 10px;
          padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.65rem;
        }
        button {
          width: fit-content; padding: 0.45rem 0.8rem; border-radius: 6px;
          border: 1px solid #3b82f6; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer;
        }
        pre { margin: 0; background: #020617; padding: 0.7rem; border-radius: 6px; color: #7dd3fc; font-size: 0.78rem; }
      </style>
      <div class="box">
        <strong>Server Dashboard (Admin)</strong>
        <button type="button" data-action="refresh-library">Scan All Media Libraries</button>
        <pre>${escapeHtml(JSON.stringify(info || { status: 'ready' }, null, 2))}</pre>
      </div>
    `;

    root.querySelector('button[data-action="refresh-library"]')?.addEventListener('click', () => {
      this.dispatchEvent(
        new CustomEvent('sbc-admin-action', {
          bubbles: true,
          composed: true,
          detail: { action: 'refresh-library' },
        }),
      );
    });
  }
}
