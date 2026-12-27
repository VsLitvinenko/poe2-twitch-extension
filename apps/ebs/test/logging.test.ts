import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { ERROR_CODES, type ApiErrorDto } from '@poe2-twitch/shared';
import { createApp, type CreateAppOptions } from '../src/app.js';
import type { BuildRepository, StoredBuild } from '../src/db/build-repository.js';
import { InMemoryBuildRepository } from '../src/db/in-memory-build-repository.js';
import { NullIconResolver } from '../src/icons/icon-resolver.js';
import { Poe2DbIconResolver } from '../src/icons/poe2db-icon-resolver.js';
import { createLogger } from '../src/logger.js';

const fixtureCode = fs.readFileSync(
  path.join(import.meta.dirname, 'fixtures', 'pob-code.txt'),
  'utf8',
).trim();

const TEST_SECRET = Buffer.from('super-secret-twitch-extension-key-for-tests').toString('base64');

type LogRecord = Record<string, any>;

function recordingLogger() {
  const records: LogRecord[] = [];
  const logger = createLogger({
    level: 'debug',
    format: 'json',
    write: (line) => {
      records.push(JSON.parse(line) as LogRecord);
    },
  });
  return { logger, records };
}

async function waitForLog(
  records: LogRecord[],
  predicate: (record: LogRecord) => boolean,
): Promise<LogRecord> {
  const deadline = Date.now() + 1000;
  while (Date.now() < deadline) {
    const found = records.find(predicate);
    if (found) return found;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  assert.fail(`log record not found; records: ${JSON.stringify(records)}`);
}

async function withServer<T>(
  options: CreateAppOptions,
  run: (baseUrl: string) => Promise<T>,
): Promise<T> {
  const server = http.createServer(createApp(options));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    return await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('HTTP access log: one record per request with requestId, path without query and no body secrets', async () => {
  const { logger, records } = recordingLogger();

  await withServer(
    {
      icons: new NullIconResolver(),
      repository: new InMemoryBuildRepository(),
      logger,
      auth: { secret: null, allowDevBypass: true },
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/build/parse?token=query-secret`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-request-id': 'client-req-001' },
        body: JSON.stringify({ code: fixtureCode, characterName: 'SecretCharacterName' }),
      });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-request-id'), 'client-req-001');
      await res.json();

      const completion = await waitForLog(records, (record) => record['msg'] === 'request completed');
      assert.equal(completion['service'], 'ebs');
      assert.equal(completion['component'], 'http');
      assert.equal(completion['level'], 'info');
      assert.equal(completion['requestId'], 'client-req-001');
      assert.equal(completion['method'], 'POST');
      assert.equal(completion['path'], '/api/build/parse');
      assert.equal(completion['status'], 200);
      assert.equal(typeof completion['durationMs'], 'number');

      const serialized = JSON.stringify(records);
      assert.ok(!serialized.includes('query-secret'));
      assert.ok(!serialized.includes(fixtureCode));
      assert.ok(!serialized.includes('SecretCharacterName'));
    },
  );
});

test('HTTP access log: 4xx is warn, unsafe requestId is replaced and JWT/query are not logged', async () => {
  const { logger, records } = recordingLogger();
  const token = 'header.payload.signature-secret-token';

  await withServer(
    {
      icons: new NullIconResolver(),
      repository: new InMemoryBuildRepository(),
      logger,
      auth: { secret: TEST_SECRET, allowDevBypass: false },
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/channel/channel-1/builds?secret=query-secret`, {
        headers: { 'x-extension-jwt': token, 'x-request-id': 'bad id <script>' },
      });
      assert.equal(res.status, 401);
      const requestId = res.headers.get('x-request-id');
      assert.ok(requestId);
      assert.notEqual(requestId, 'bad id <script>');
      assert.match(requestId, /^[0-9a-f-]{36}$/i);
      await res.json();

      const completion = await waitForLog(records, (record) => record['msg'] === 'request completed');
      assert.equal(completion['level'], 'warn');
      assert.equal(completion['status'], 401);
      assert.equal(completion['path'], '/api/channel/channel-1/builds');
      assert.equal(completion['requestId'], requestId);

      const serialized = JSON.stringify(records);
      assert.ok(!serialized.includes('secret-token'));
      assert.ok(!serialized.includes('query-secret'));
    },
  );
});

test('HTTP 500: error middleware logs stack with the same requestId as the access record', async () => {
  const { logger, records } = recordingLogger();
  const failure = new Error('mongo exploded');
  const failingRepository: BuildRepository = {
    listByChannel: async () => {
      throw failure;
    },
    getById: async () => {
      throw failure;
    },
    create: async () => {
      throw failure;
    },
    update: async () => {
      throw failure;
    },
    delete: async () => {
      throw failure;
    },
    setActive: async () => {
      throw failure;
    },
    getActiveBuildId: async () => {
      throw failure;
    },
  };

  await withServer(
    {
      icons: new NullIconResolver(),
      repository: failingRepository,
      logger,
      auth: { secret: null, allowDevBypass: true },
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/channel/dev/build`);
      assert.equal(res.status, 500);
      assert.equal(((await res.json()) as ApiErrorDto).error, ERROR_CODES.INTERNAL_ERROR);
      const requestId = res.headers.get('x-request-id');
      assert.ok(requestId);

      const errorRecord = await waitForLog(
        records,
        (record) => record['msg'] === 'unhandled request error',
      );
      assert.equal(errorRecord['level'], 'error');
      assert.equal(errorRecord['requestId'], requestId);
      assert.equal(errorRecord['method'], 'GET');
      assert.equal(errorRecord['path'], '/api/channel/dev/build');
      assert.equal(errorRecord['err']['message'], 'mongo exploded');
      assert.match(errorRecord['err']['stack'], /mongo exploded/);

      const completion = await waitForLog(records, (record) => record['msg'] === 'request completed');
      assert.equal(completion['level'], 'error');
      assert.equal(completion['status'], 500);
      assert.equal(completion['requestId'], requestId);
    },
  );
});

test('stored active build that no longer parses is logged as error without storing/leaking its code', async () => {
  const { logger, records } = recordingLogger();
  const invalidCode = '!!!not-valid-base64!!!';
  const stored: StoredBuild = {
    id: 'build-1',
    channelId: 'dev',
    code: invalidCode,
    showNote: false,
    summary: {
      className: 'Witch',
      ascendancy: 'Blood Mage',
      level: 90,
      mainSkillName: null,
      mainSkillGroup: null,
      treeVersion: '1_0',
    },
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };
  const repository: BuildRepository = {
    listByChannel: async () => [stored],
    getById: async (channelId, buildId) =>
      channelId === 'dev' && buildId === 'build-1' ? stored : null,
    create: async () => stored,
    update: async () => stored,
    delete: async () => true,
    setActive: async () => true,
    getActiveBuildId: async () => 'build-1',
  };

  await withServer(
    {
      icons: new NullIconResolver(),
      repository,
      logger,
      auth: { secret: null, allowDevBypass: true },
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/channel/dev/build`);
      assert.equal(res.status, 400);
      assert.equal(((await res.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_POB_CODE);

      const serviceError = await waitForLog(
        records,
        (record) => record['msg'] === 'stored active build failed to parse',
      );
      assert.equal(serviceError['level'], 'error');
      assert.equal(serviceError['component'], 'builds');
      assert.equal(serviceError['channelId'], 'dev');
      assert.equal(serviceError['buildId'], 'build-1');
      assert.equal(serviceError['err']['name'], 'PobError');
      assert.equal(serviceError['err']['code'], ERROR_CODES.INVALID_POB_CODE);
      assert.match(serviceError['err']['stack'], /PobError/);

      const completion = await waitForLog(records, (record) => record['msg'] === 'request completed');
      assert.equal(completion['level'], 'warn');
      assert.equal(completion['status'], 400);
      assert.ok(!JSON.stringify(records).includes(invalidCode));
    },
  );
});

test('icon resolver logs corrupt cache and exhausted network failures', async () => {
  const { logger, records } = recordingLogger();
  const cachePath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'poe2-log-')), 'icon-cache.json');
  fs.writeFileSync(cachePath, '{ not json');

  let calls = 0;
  const fetchImpl = (async () => {
    calls++;
    return new Response('unavailable', { status: 503 });
  }) as typeof fetch;

  const resolver = new Poe2DbIconResolver({ cachePath, fetchImpl, logger, maxRetries: 1 });
  const icons = await resolver.resolveAll([
    { key: 'gem:Bonestorm', kind: 'gem', queries: ['Bonestorm'] },
  ]);
  await resolver.flush();

  assert.equal(icons.get('gem:Bonestorm'), null);
  assert.equal(calls, 1);

  const cacheWarning = records.find(
    (record) => record['msg'] === 'failed to parse icon cache; starting with an empty cache',
  );
  assert.ok(cacheWarning);
  assert.equal(cacheWarning['level'], 'warn');
  assert.equal(cacheWarning['provider'], 'poe2db');

  const fetchWarning = records.find((record) => record['msg'] === 'poe2db page fetch failed');
  assert.ok(fetchWarning);
  assert.equal(fetchWarning['level'], 'warn');
  assert.equal(fetchWarning['provider'], 'poe2db');
  assert.equal(fetchWarning['operation'], 'fetch page');
  assert.equal(fetchWarning['err']['message'], 'poe2db responded with 503');
});
