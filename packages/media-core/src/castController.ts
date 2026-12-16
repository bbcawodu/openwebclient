import type { EventBus } from '@openwebclient/core/types';

/** Structural backend contract required to discover remote cast targets and dispatch commands. */
export interface CastBackendLike {
  id?: string;
  capabilities?: { remoteCast?: boolean };
  sessions: {
    listRemoteSessions(): Promise<Array<Record<string, unknown>>>;
    sendRemoteCommand(args: {
      sessionId: string;
      command: string;
      itemId?: string;
    }): Promise<unknown>;
  };
}

export function createCastController({
  backend,
  eventBus = null,
}: {
  backend?: CastBackendLike;
  eventBus?: EventBus | null;
} = {}) {
  let sessions: Array<Record<string, unknown>> = [];
  let selectedSessionId: string | null = null;

  function emit(type: string, detail: Record<string, unknown> = {}): void {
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

  function selectTarget(sessionId: string | null) {
    selectedSessionId = sessionId;
    emit('cast:target-selected', { sessionId });
    return selectedSessionId;
  }

  async function castItem(itemId: string, sessionId: string | null = selectedSessionId) {
    if (!backend?.capabilities?.remoteCast) {
      throw new Error(`Backend "${backend?.id ?? 'unknown'}" does not support remote casting.`);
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

  async function sendCommand(command: string, sessionId: string | null = selectedSessionId) {
    if (!backend) throw new Error('Cast backend is not configured.');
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
