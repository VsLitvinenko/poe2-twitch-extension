export const LOG_LEVELS = ['debug', 'info', 'warn', 'error', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export type LogFormat = 'json' | 'text';
export type LogFields = Record<string, unknown>;
export type LogStream = 'stdout' | 'stderr';

export interface Logger {
  debug(msg: string, fields?: LogFields): void;
  info(msg: string, fields?: LogFields): void;
  warn(msg: string, fields?: LogFields): void;
  error(msg: string, fields?: LogFields): void;
  child(bindings: LogFields): Logger;
}

export interface CreateLoggerOptions {
  /** Minimum level to emit (`silent` disables output). Defaults to `info`. */
  level?: LogLevel;
  /** Defaults to JSON in production and human-readable text otherwise. */
  format?: LogFormat;
  /** Context fields attached to every record of this logger and its children. */
  bindings?: LogFields;
  now?: () => Date;
  /** Output sink (injectable for tests). */
  write?: (line: string, stream: LogStream) => void;
}

const LEVEL_RANK: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

const RESERVED_KEYS = new Set(['time', 'level', 'msg', 'service']);
const MAX_FIELD_DEPTH = 6;

export function isLogLevel(value: string): value is LogLevel {
  return (LOG_LEVELS as readonly string[]).includes(value);
}

/** Parses `LOG_LEVEL` (case-insensitive, defaults to `info`); throws on unknown values. */
export function parseLogLevel(raw: string | undefined): LogLevel {
  const value = raw?.trim().toLowerCase() || 'info';
  if (!isLogLevel(value)) {
    throw new Error(
      `Invalid LOG_LEVEL value: ${raw} (expected "debug", "info", "warn", "error" or "silent")`,
    );
  }
  return value;
}

function defaultWrite(line: string, stream: LogStream): void {
  const target = stream === 'stderr' ? process.stderr : process.stdout;
  target.write(`${line}\n`);
}

function normalizeValue(value: unknown, seen: WeakSet<object>, depth: number): unknown {
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'symbol') return value.toString();
  if (typeof value === 'function') return `[Function ${value.name || 'anonymous'}]`;
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) return serializeError(value, seen, depth);
  if (seen.has(value)) return '[Circular]';
  if (depth >= MAX_FIELD_DEPTH) return '[Truncated]';

  seen.add(value);
  try {
    if (Array.isArray(value)) {
      return value.map((item) => normalizeValue(item, seen, depth + 1));
    }
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      result[key] = normalizeValue(item, seen, depth + 1);
    }
    return result;
  } finally {
    seen.delete(value);
  }
}

function serializeError(err: Error, seen: WeakSet<object>, depth: number): Record<string, unknown> {
  const out: Record<string, unknown> = {
    name: err.name,
    message: err.message,
  };
  if (typeof err.stack === 'string') out['stack'] = err.stack;

  const code = (err as { code?: unknown }).code;
  if (typeof code === 'string' || typeof code === 'number') out['code'] = code;

  if (depth < MAX_FIELD_DEPTH && 'cause' in err && err.cause !== undefined) {
    if (seen.has(err)) {
      out['cause'] = '[Circular]';
    } else {
      seen.add(err);
      try {
        out['cause'] = normalizeValue(err.cause, seen, depth + 1);
      } finally {
        seen.delete(err);
      }
    }
  }
  return out;
}

function assignFields(record: Record<string, unknown>, fields: LogFields | undefined): void {
  if (!fields) return;
  for (const [key, value] of Object.entries(fields)) {
    if (RESERVED_KEYS.has(key) || value === undefined) continue;
    record[key] = normalizeValue(value, new WeakSet<object>(), 0);
  }
}

function formatTextValue(value: unknown): string {
  if (typeof value === 'string') return /\s/.test(value) ? JSON.stringify(value) : value;
  if (typeof value === 'object' && value !== null) return JSON.stringify(value);
  return String(value);
}

function formatText(record: Record<string, unknown>): string {
  const time = String(record['time'] ?? '');
  const level = String(record['level'] ?? '').toUpperCase().padEnd(5);
  const msg = String(record['msg'] ?? '');
  const parts = [`${time} ${level} ${msg}`];

  for (const [key, value] of Object.entries(record)) {
    if (key === 'time' || key === 'level' || key === 'msg' || value === undefined) continue;
    if (key === 'err' && value && typeof value === 'object') {
      const err = value as Record<string, unknown>;
      const stack =
        typeof err['stack'] === 'string'
          ? err['stack']
          : [err['name'], err['message']].filter(Boolean).join(': ');
      parts.push(`err=${String(stack)}`);
      continue;
    }
    parts.push(`${key}=${formatTextValue(value)}`);
  }
  return parts.join(' ');
}

export function createLogger(options: CreateLoggerOptions = {}): Logger {
  const level = options.level ?? 'info';
  const format = options.format ?? (process.env.NODE_ENV === 'production' ? 'json' : 'text');
  const now = options.now ?? (() => new Date());
  const write = options.write ?? defaultWrite;
  const bindings = options.bindings ?? {};

  const emit = (entryLevel: Exclude<LogLevel, 'silent'>, msg: string, fields?: LogFields): void => {
    if (LEVEL_RANK[entryLevel] < LEVEL_RANK[level]) return;

    const record: Record<string, unknown> = {
      time: now().toISOString(),
      level: entryLevel,
      msg,
      service: 'ebs',
    };
    assignFields(record, bindings);
    assignFields(record, fields);

    const stream: LogStream = entryLevel === 'warn' || entryLevel === 'error' ? 'stderr' : 'stdout';
    write(format === 'json' ? JSON.stringify(record) : formatText(record), stream);
  };

  return {
    debug: (msg, fields) => emit('debug', msg, fields),
    info: (msg, fields) => emit('info', msg, fields),
    warn: (msg, fields) => emit('warn', msg, fields),
    error: (msg, fields) => emit('error', msg, fields),
    child: (childBindings) =>
      createLogger({
        level,
        format,
        now,
        write,
        bindings: { ...bindings, ...childBindings },
      }),
  };
}

/** Logger that drops every record (default for tests and library use). */
export const silentLogger: Logger = createLogger({ level: 'silent' });
