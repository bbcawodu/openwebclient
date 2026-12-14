/**
 * Event-driven Remote Cast / Companion Session controller delegating
 * device discovery and playback commands to `backend.sessions`.
 */
export function createCastController({ backend, eventBus = null } = {}) {
  let sessions = [];
  let selectedSessionId = null;

  function emit(type, detail = {}) {
    if (eventBus) {
      eventBus.emit(type, {
        selectedSessionId,
        sessions: sessions.slice(),
        ...detail,
      });
    }
  }

  async function discoverSessions() {
    if (!backend?.capabilities?.remoteCast) {
      sessions = [];
      return [];
    }
    sessions = await backend.sessions.listRemoteSessions();
    emit('cast:sessions-updated');
    return sessions.slice();
  }

  function selectTarget(sessionId) {
    selectedSessionId = sessionId;
    emit('cast:target-selected', { sessionId });
    return selectedSessionId;
  }

  async function castItem(itemId, sessionId = selectedSessionId) {
    if (!backend?.capabilities?.remoteCast) {
      throw new Error(`Backend "${backend?.id}" does not support remote casting.`);
    }
    if (!sessionId) throw new Error('Select a target cast session first.');
    const res = await backend.sessions.sendRemoteCommand({
      sessionId,
      command: 'playItem',
      itemId,
    });
    sessions = await backend.sessions.listRemoteSessions();
    emit('cast:command-sent', { sessionId, command: 'playItem', itemId });
    return res;
  }

  async function sendCommand(command, sessionId = selectedSessionId) {
    if (!sessionId) throw new Error('Select a target cast session first.');
    const res = await backend.sessions.sendRemoteCommand({ sessionId, command });
    emit('cast:command-sent', { sessionId, command });
    return res;
  }

  return Object.freeze({
    getState: () => ({
      supported: Boolean(backend?.capabilities?.remoteCast),
      selectedSessionId,
      sessions: sessions.slice(),
    }),
    discoverSessions,
    selectTarget,
    castItem,
    sendCommand,
  });
}
