import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLogger, parseLogLevel, type LogStream } from '../src/logger.js';

const FIXED_TIME = '2026-01-02T03:04:05.000Z';

interface Captured {
  line: string;
  stream: LogStream;
}

function recordingSink() {
  const captured: Captured[] = [];
  const write = (line: string, stream: LogStream): void => {
    captured.push({ line, stream });
  };
  const json = (records: Captured[]) =>
    records.map((entry) => JSON.parse(entry.line) as Record<string, any>);
  return { captured, write, json };
}

test('logger: filters by level and routes warn/error to stderr', () => {
  const sink = recordingSink();
  const logger = createLogger({
    level: 'warn',
    format: 'json',
    now: () => new Date(FIXED_TIME),
    write: sink.write,
  });

  logger.debug('debug message');
  logger.info('info message');
  logger.warn('warn message', { status: 404 });
  logger.error('error message', { status: 500 });
  logger.child({ requestId: 'req-1' }).info('child info is filtered');
  logger.child({ requestId: 'req-2' }).warn('child warn passes');

  assert.equal(sink.captured.length, 3);
  assert.deepEqual(
    sink.captured.map((entry) => sink.json([entry])[0]!['level']),
    ['warn', 'error', 'warn'],
  );
  assert.deepEqual(
    sink.captured.map((entry) => entry.stream),
    ['stderr', 'stderr', 'stderr'],
  );
  assert.equal(sink.json([sink.captured[2]!])[0]!['requestId'], 'req-2');
});

test('logger: JSON record shape, child bindings and reserved field protection', () => {
  const sink = recordingSink();
  const logger = createLogger({
    level: 'debug',
    format: 'json',
    now: () => new Date(FIXED_TIME),
    write: sink.write,
    bindings: { component: 'root', service: 'not-ebs' },
  });

  const child = logger.child({ requestId: 'req-1', component: 'http' });
  child.info('request completed', {
    status: 200,
    durationMs: 1.5,
    skipped: undefined,
    level: 'error',
    msg: 'overridden',
    service: 'evil',
    time: '1970-01-01T00:00:00.000Z',
  });

  assert.equal(sink.captured.length, 1);
  assert.equal(sink.captured[0]!.stream, 'stdout');
  const record = sink.json(sink.captured)[0]!;
  assert.equal(record['time'], FIXED_TIME);
  assert.equal(record['level'], 'info');
  assert.equal(record['msg'], 'request completed');
  assert.equal(record['service'], 'ebs');
  assert.equal(record['component'], 'http');
  assert.equal(record['requestId'], 'req-1');
  assert.equal(record['status'], 200);
  assert.equal(record['durationMs'], 1.5);
  assert.equal('skipped' in record, false);
});

test('logger: serializes errors with stack/code/cause and handles unusual values', () => {
  const sink = recordingSink();
  const logger = createLogger({
    level: 'error',
    format: 'json',
    now: () => new Date(FIXED_TIME),
    write: sink.write,
  });

  const cause = Object.assign(new Error('root cause'), { code: 'ECONNREFUSED' });
  const err = Object.assign(new Error('outer failure', { cause }), { code: 'E_OUTER' });
  const cyclic: Record<string, unknown> = { name: 'loop' };
  cyclic['self'] = cyclic;

  logger.error('failed', {
    err,
    reason: 'plain string',
    big: 42n,
    cyclic,
    date: new Date('2026-01-01T00:00:00.000Z'),
  });

  const record = sink.json(sink.captured)[0]!;
  const serializedErr = record['err'] as Record<string, any>;
  assert.equal(serializedErr['name'], 'Error');
  assert.equal(serializedErr['message'], 'outer failure');
  assert.equal(serializedErr['code'], 'E_OUTER');
  assert.match(serializedErr['stack'], /outer failure/);
  assert.equal(serializedErr['cause']['message'], 'root cause');
  assert.equal(serializedErr['cause']['code'], 'ECONNREFUSED');
  assert.equal(record['reason'], 'plain string');
  assert.equal(record['big'], '42');
  assert.equal((record['cyclic'] as Record<string, unknown>)['self'], '[Circular]');
  assert.equal(record['date'], '2026-01-01T00:00:00.000Z');
});

test('logger: text format is human-readable and keeps error details', () => {
  const sink = recordingSink();
  const logger = createLogger({
    level: 'info',
    format: 'text',
    now: () => new Date(FIXED_TIME),
    write: sink.write,
  });

  logger.warn('cache failed', { status: 500, note: 'two words' });
  logger.error('boom', { err: Object.assign(new Error('bad'), { code: 'X' }) });

  const warnLine = sink.captured[0]!.line;
  assert.ok(!warnLine.startsWith('{'));
  assert.ok(warnLine.includes(FIXED_TIME));
  assert.ok(warnLine.includes('WARN'));
  assert.ok(warnLine.includes('cache failed'));
  assert.ok(warnLine.includes('status=500'));
  assert.ok(warnLine.includes('note="two words"'));
  assert.equal(sink.captured[0]!.stream, 'stderr');

  const errorLine = sink.captured[1]!.line;
  assert.ok(errorLine.includes('ERROR'));
  assert.ok(errorLine.includes('boom'));
  assert.match(errorLine, /err=Error: bad/);
  assert.equal(sink.captured[1]!.stream, 'stderr');
});

test('parseLogLevel: defaults to info, accepts known levels and rejects unknown ones', () => {
  assert.equal(parseLogLevel(undefined), 'info');
  assert.equal(parseLogLevel(''), 'info');
  assert.equal(parseLogLevel('DEBUG'), 'debug');
  assert.equal(parseLogLevel(' warn '), 'warn');
  assert.equal(parseLogLevel('silent'), 'silent');
  assert.throws(() => parseLogLevel('verbose'), /Invalid LOG_LEVEL/);
});

test('logger: default level is info', () => {
  const sink = recordingSink();
  const logger = createLogger({ format: 'json', write: sink.write });
  logger.debug('hidden');
  logger.info('shown');
  assert.equal(sink.captured.length, 1);
  assert.equal(sink.json(sink.captured)[0]!['msg'], 'shown');
});
