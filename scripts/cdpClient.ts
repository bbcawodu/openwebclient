import net from 'node:net';

interface CdpResponseMessage {
  readonly id?: number;
  readonly method?: string;
  readonly params?: Record<string, unknown>;
  readonly result?: Record<string, unknown>;
  readonly error?: { readonly message?: string };
}

/** Minimal zero-dependency Chrome DevTools Protocol client over Node 22 native WebSocket. */
export interface CdpClient {
  readonly send: (method: string, params?: Record<string, unknown>) => Promise<Record<string, unknown>>;
  readonly on: (method: string, fn: (params: Record<string, unknown>) => void) => void;
  readonly close: () => void;
}

/** Sleeps asynchronously for `ms` milliseconds. */
export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Allocates an ephemeral free localhost TCP port for headless Chromium remote debugging. */
export function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

/** Waits for Chromium's DevTools HTTP target list and connects a typed CDP WebSocket session. */
export async function connectCdp(port: number): Promise<CdpClient> {
  let wsUrl = '';
  for (let i = 0; i < 40 && !wsUrl; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = (await res.json()) as Array<{ type?: string; webSocketDebuggerUrl?: string }>;
      wsUrl = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl)?.webSocketDebuggerUrl ?? '';
    } catch {
      wsUrl = '';
    }
    if (!wsUrl) await sleep(250);
  }
  if (!wsUrl) throw new Error('Timed out waiting for headless Chromium CDP endpoint.');

  const ws = new WebSocket(wsUrl);
  const pending = new Map<number, { resolve: (v: Record<string, unknown>) => void; reject: (e: Error) => void }>();
  const listeners = new Map<string, Array<(p: Record<string, unknown>) => void>>();
  let seq = 0;

  await new Promise<void>((resolve, reject) => {
    ws.addEventListener('open', () => resolve(), { once: true });
    ws.addEventListener('error', () => reject(new Error('CDP WebSocket connection failed')), { once: true });
  });

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(String(event.data)) as CdpResponseMessage;
    if (msg.id && pending.has(msg.id)) {
      const entry = pending.get(msg.id)!;
      pending.delete(msg.id);
      if (msg.error) entry.reject(new Error(msg.error.message ?? 'CDP error'));
      else entry.resolve(msg.result ?? {});
      return;
    }

    if (msg.method) {
      for (const fn of listeners.get(msg.method) ?? []) fn(msg.params ?? {});
    }
  });

  return {
    send: (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    }),
    on: (method, fn) => { listeners.set(method, [...(listeners.get(method) ?? []), fn]); },
    close: () => { ws.close(); },
  };
}
