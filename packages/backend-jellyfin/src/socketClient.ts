import type { EventBus } from '@openwebclient/core/types';

/** Minimal WebSocket transport interface injected for browser sockets or unit test doubles. */
export interface WebSocketLike {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  addEventListener(type: string, listener: (ev: { data?: unknown }) => void): void;
}

/** Parsed JSON envelope exchanged over the Jellyfin `/socket` WebSocket endpoint. */
export interface JellyfinSocketMessage {
  MessageType?: string;
  MessageId?: string;
  Data?: unknown;
}

/** Lifecycle handle for managing a persistent Jellyfin WebSocket connection and outbound frames. */
export interface JellyfinSocketClient {
  readonly url: string;
  isConnected(): boolean;
  connect(): void;
  disconnect(): void;
  sendMessage(messageType: string, data?: unknown): boolean;
  getReconnectCount(): number;
}

export function buildJellyfinSocketUrl(serverUrl: string, accessToken: string, deviceId: string): string {
  const parsed = new URL(serverUrl);
  const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
  const basePath = parsed.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams({ api_key: accessToken, deviceId });
  return `${wsProto}//${parsed.host}${basePath}/socket?${params.toString()}`;
}

function unrefTimer(timer: unknown): void {
  if (timer && typeof timer === 'object' && 'unref' in timer && typeof timer.unref === 'function') {
    (timer as { unref: () => void }).unref();
  }
}

function defaultWebSocketFactory(u: string): WebSocketLike {
  const native = new WebSocket(u);
  return {
    get readyState() { return native.readyState; },
    send: (d: string) => native.send(d),
    close: (c?: number, r?: string) => native.close(c, r),
    addEventListener: (t: string, fn: (ev: { data?: unknown }) => void) => {
      native.addEventListener(t, (e) => fn({ data: 'data' in e ? (e as MessageEvent).data : undefined }));
    },
  };
}

/** Persistent Jellyfin `/socket` client with KeepAlive, backoff reconnect, and EventBus routing. */
export function createJellyfinSocketClient(options: {
  serverUrl: string;
  accessToken: string;
  deviceId?: string;
  eventBus?: EventBus | null;
  webSocketFactory?: (url: string) => WebSocketLike;
  reconnectBaseMs?: number;
  maxReconnectAttempts?: number;
}): JellyfinSocketClient {
  const {
    serverUrl, accessToken, deviceId = 'openclient-device-1', eventBus = null,
    webSocketFactory = defaultWebSocketFactory, reconnectBaseMs = 1000, maxReconnectAttempts = 5,
  } = options;
  const url = buildJellyfinSocketUrl(serverUrl, accessToken, deviceId);

  let ws: WebSocketLike | null = null;
  let connected = false;
  let intentionalClose = false;
  let reconnectCount = 0;
  let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  function clearTimers(): void {
    if (keepAliveTimer !== null) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
    if (reconnectTimer !== null) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  }

  function sendMessage(messageType: string, data?: unknown): boolean {
    if (!ws || !connected) return false;
    ws.send(JSON.stringify({ MessageType: messageType, ...(data !== undefined ? { Data: data } : {}) }));
    return true;
  }

  function handleIncoming(raw: unknown): void {
    if (typeof raw !== 'string') return;
    let msg: JellyfinSocketMessage;
    try { msg = JSON.parse(raw) as JellyfinSocketMessage; } catch { return; }

    const type = msg.MessageType || '';
    if (type === 'ForceKeepAlive') {
      const intervalSec = Math.max(5, Math.floor(Number(msg.Data || 30) / 2));
      if (keepAliveTimer !== null) clearInterval(keepAliveTimer);
      keepAliveTimer = setInterval(() => { sendMessage('KeepAlive'); }, intervalSec * 1000);
      unrefTimer(keepAliveTimer);
      sendMessage('KeepAlive');
      return;
    }

    if (type === 'Playstate') eventBus?.emit('jellyfin:playstate', msg.Data);
    else if (type === 'GeneralCommand') eventBus?.emit('jellyfin:command', msg.Data);
    else if (type === 'SyncPlayGroupUpdate' || type === 'SyncPlayCommand') eventBus?.emit('jellyfin:syncplay', { type, data: msg.Data });
    else if (type === 'LibraryChanged' || type === 'ScheduledTasksInfo') eventBus?.emit('jellyfin:library-changed', { type, data: msg.Data });
    else if (type === 'Sessions') eventBus?.emit('jellyfin:sessions', msg.Data);
  }

  function connect(): void {
    intentionalClose = false;
    clearTimers();
    ws = webSocketFactory(url);

    ws.addEventListener('open', () => {
      connected = true;
      reconnectCount = 0;
      eventBus?.emit('jellyfin:socket-open', { url });
    });
    ws.addEventListener('message', (ev) => handleIncoming(ev.data));
    ws.addEventListener('close', () => {
      connected = false;
      clearTimers();
      eventBus?.emit('jellyfin:socket-close', { intentional: intentionalClose });
      if (!intentionalClose && reconnectCount < maxReconnectAttempts) {
        const delay = reconnectBaseMs * Math.pow(2, reconnectCount);
        reconnectCount += 1;
        reconnectTimer = setTimeout(() => connect(), delay);
        unrefTimer(reconnectTimer);
      }
    });
  }

  function disconnect(): void {
    intentionalClose = true;
    connected = false;
    clearTimers();
    ws?.close(1000, 'Client disconnect');
    ws = null;
  }

  return Object.freeze({
    url, isConnected: () => connected, connect, disconnect, sendMessage,
    getReconnectCount: () => reconnectCount,
  });
}
