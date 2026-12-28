import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { after, before, test } from 'node:test';
import { ERROR_CODES, type ApiErrorDto, type BuildDto } from '@poe2-twitch/shared';
import { createApp } from '../src/app.js';
import { Poe2DbIconResolver } from '../src/icons/poe2db-icon-resolver.js';
import { encodePobCode } from '../src/pob/decode.js';

const fixtureCode = fs.readFileSync(
  path.join(import.meta.dirname, 'fixtures', 'pob-code.txt'),
  'utf8',
).trim();

let server: http.Server;
let baseUrl: string;

before(async () => {
  // Offline resolver with an empty cache: icons stay null, no network is touched.
  const cachePath = path.join(
    fs.mkdtempSync(path.join(os.tmpdir(), 'poe2-routes-')),
    'icon-cache.json',
  );
  const icons = new Poe2DbIconResolver({ cachePath, enabled: false });
  const app = createApp({ icons });
  server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

function postParse(body: string, headers: Record<string, string> = { 'content-type': 'application/json' }) {
  return fetch(`${baseUrl}/api/build/parse`, { method: 'POST', headers, body });
}

test('GET /health returns ok', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { status: string; service: string };
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'poe2-twitch-ebs');
});

test('GET /api/userscript/poe-ninja-sync.user.js serves the userscript', async () => {
  const res = await fetch(`${baseUrl}/api/userscript/poe-ninja-sync.user.js`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') ?? '', /javascript/);
  assert.equal(res.headers.get('cache-control'), 'no-cache');

  const body = await res.text();
  assert.match(body, /\/\/ ==UserScript==/);
  assert.match(body, /@match\s+https:\/\/poe\.ninja\/\*/);
  assert.match(body, /@match\s+https:\/\/dashboard\.twitch\.tv\/\*/);
  assert.match(body, /@grant\s+GM_openInTab/);
  assert.match(
    body,
    /@updateURL\s+https:\/\/poe2tvtiltvinenko\.ru\/api\/userscript\/poe-ninja-sync\.user\.js/,
  );
  assert.match(
    body,
    /@downloadURL\s+https:\/\/poe2tvtiltvinenko\.ru\/api\/userscript\/poe-ninja-sync\.user\.js/,
  );
  assert.match(body, /@version\s+0\.4\.0/);
});

test('POST /api/build/parse returns the parsed build', async () => {
  const res = await postParse(
    JSON.stringify({
      code: fixtureCode,
      characterName: 'DemoBloodMage',
    }),
  );
  assert.equal(res.status, 200);
  const build = (await res.json()) as BuildDto;
  assert.equal(build.meta.characterName, 'DemoBloodMage');
  assert.equal(build.items.length, 14);
  assert.equal(build.jewels.length, 5);
  assert.equal(build.skillGroups.length, 11);
  assert.equal(build.passives.allocatedNodeIds.length, 147);
  assert.equal(build.stats.length, 41);
});

test('POST /api/build/parse error codes: 400 / 413 / 422', async () => {
  const missing = await postParse(JSON.stringify({}));
  assert.equal(missing.status, 400);
  assert.equal(((await missing.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_POB_CODE);

  const badJson = await postParse('{not json');
  assert.equal(badJson.status, 400);
  assert.equal(((await badJson.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_POB_CODE);

  const badCode = await postParse(JSON.stringify({ code: '!!! not base64 !!!' }));
  assert.equal(badCode.status, 400);
  assert.equal(((await badCode.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_POB_CODE);

  const tooLarge = await postParse(JSON.stringify({ code: 'A'.repeat(300 * 1024) }));
  assert.equal(tooLarge.status, 413);
  assert.equal(((await tooLarge.json()) as ApiErrorDto).error, ERROR_CODES.POB_TOO_LARGE);

  const oldTree = await postParse(
    JSON.stringify({
      code: encodePobCode(
        `<PathOfBuilding2><Build className="Witch" ascendClassName="Blood Mage" level="90"/><Tree activeSpec="1"><Spec treeVersion="0_5" nodes="52"/></Tree></PathOfBuilding2>`,
      ),
    }),
  );
  assert.equal(oldTree.status, 422);
  assert.equal(((await oldTree.json()) as ApiErrorDto).error, ERROR_CODES.UNSUPPORTED_TREE_VERSION);
});

test('GET /api/tree/1_0 serves gzip JSON with ETag and 304 support', async () => {
  const res = await fetch(`${baseUrl}/api/tree/1_0`, {
    headers: { 'accept-encoding': 'gzip' },
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') ?? '', /application\/json/);
  assert.equal(res.headers.get('content-encoding'), 'gzip');
  const etag = res.headers.get('etag');
  assert.ok(etag);
  assert.match(res.headers.get('cache-control') ?? '', /max-age/);

  // `fetch` decompresses the body transparently.
  const tree = (await res.json()) as { version: string; nodes: Record<string, unknown> };
  assert.equal(tree.version, '1_0');
  assert.equal(Object.keys(tree.nodes).length, 5459);

  // Raw HTTP: Node's `fetch` adds `cache-control: no-cache` when a conditional header is set,
  // which (correctly) bypasses the freshness check.
  const cached = await new Promise<{ status: number; headers: http.IncomingHttpHeaders; bytes: number }>(
    (resolve, reject) => {
      const req = http.get(
        `${baseUrl}/api/tree/1_0`,
        { headers: { 'if-none-match': etag, 'accept-encoding': 'gzip' } },
        (res) => {
          let bytes = 0;
          res.on('data', (chunk: Buffer) => (bytes += chunk.length));
          res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, bytes }));
        },
      );
      req.on('error', reject);
    },
  );
  assert.equal(cached.status, 304);
  assert.equal(cached.headers.etag, etag);
  assert.equal(cached.bytes, 0);

  // Raw gzip size sanity check (compression middleware shrinks the ~1.7 MB JSON).
  const raw = await fetch(`${baseUrl}/api/tree/1_0`, {
    headers: { 'accept-encoding': 'identity' },
  });
  assert.equal(raw.headers.get('content-encoding'), null);
  const text = await raw.text();
  assert.ok(text.length > 1_000_000);
  assert.ok(zlib.gzipSync(text).length < text.length);
});

test('GET /api/tree/:version returns 404 for unknown versions', async () => {
  const res = await fetch(`${baseUrl}/api/tree/9_9`);
  assert.equal(res.status, 404);
  assert.equal(((await res.json()) as ApiErrorDto).error, ERROR_CODES.UNSUPPORTED_TREE_VERSION);
});

test('unknown routes return 404 JSON', async () => {
  const res = await fetch(`${baseUrl}/api/unknown`);
  assert.equal(res.status, 404);
  assert.equal(((await res.json()) as ApiErrorDto).error, ERROR_CODES.NOT_FOUND);
});
