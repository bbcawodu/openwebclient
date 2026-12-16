export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/** Immutable structured log record emitted to injected sinks and retained in ring history. */
export interface LogEntry {
  readonly level: LogLevel;
  readonly scope: string;
  readonly message: string;
  readonly timestamp: string;
  readonly context?: Readonly<Record<string, unknown>>;
}

export type LogSink = (entry: LogEntry) => void;

/** Scoped structured logger with child-scope derivation and isolated sink fan-out. */
export interface StructuredLogger {
  debug(message: string, context?: Record<string, unknown>): void;
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
  child(subScope: string): StructuredLogger;
  getHistory(): ReadonlyArray<LogEntry>;
}

const LEVEL_RANK: Readonly<Record<LogLevel, number>> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

/**
 * Structured, sink-injectable logger replacing raw `console.*` calls
 * across client domains (RFC-001 §8.2 / §8.4). Failing sinks are isolated
 * so logging never interrupts playback or UI rendering.
 */
export function createLogger(options: {
  scope?: string;
  minLevel?: LogLevel;
  sinks?: ReadonlyArray<LogSink>;
  maxHistory?: number;
} = {}): StructuredLogger {
  const scope = options.scope || 'openclient';
  const minRank = LEVEL_RANK[options.minLevel ?? 'info'];
  const sinks = options.sinks ?? [];
  const maxHistory = Math.max(10, options.maxHistory ?? 100);
  const history: LogEntry[] = [];

  function emit(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    if (LEVEL_RANK[level] < minRank) return;

    const entry: LogEntry = Object.freeze({
      level,
      scope,
      message,
      timestamp: new Date().toISOString(),
      ...(context ? { context: Object.freeze({ ...context }) } : {}),
    });

    history.push(entry);
    if (history.length > maxHistory) history.shift();
    for (const sink of sinks) {
      try {
        sink(entry);
      } catch {
        // Isolate failing log sinks from runtime flow
      }
    }
  }

  return Object.freeze<StructuredLogger>({
    debug: (m: string, c?: Record<string, unknown>) => emit('debug', m, c),
    info: (m: string, c?: Record<string, unknown>) => emit('info', m, c),
    warn: (m: string, c?: Record<string, unknown>) => emit('warn', m, c),
    error: (m: string, c?: Record<string, unknown>) => emit('error', m, c),
    child: (subScope: string) =>
      createLogger({
        scope: `${scope}:${subScope}`,
        minLevel: options.minLevel,
        sinks,
        maxHistory,
      }),
    getHistory: () => history.slice(),
  });
}
