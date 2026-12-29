import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import {
  ERROR_CODES,
  type ApiErrorDto,
  type BuildDto,
  type BuildListResponse,
  type ChannelBuildDto,
  type PobCodeDto,
} from '@poe2-twitch/shared';
import { createApp } from '../src/app.js';
import { verifyTwitchJwt } from '../src/auth/twitch-jwt.js';
import { InMemoryBuildRepository } from '../src/db/in-memory-build-repository.js';
import { Poe2DbIconResolver } from '../src/icons/poe2db-icon-resolver.js';
import { encodePobCode } from '../src/pob/decode.js';

const fixtureCode = fs
  .readFileSync(path.join(import.meta.dirname, 'fixtures', 'pob-code.txt'), 'utf8')
  .trim();

const TEST_SECRET = Buffer.from('super-secret-twitch-extension-key-for-tests').toString('base64');
const CHANNEL_ID = 'channel-1';
const OTHER_CHANNEL_ID = 'channel-2';

function signJwt(payload: Record<string, unknown>, secretBase64 = TEST_SECRET): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', Buffer.from(secretBase64, 'base64'))
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

function broadcasterToken(channelId = CHANNEL_ID): string {
  return signJwt({
    exp: Math.floor(Date.now() / 1000) + 3600,
    channel_id: channelId,
    role: 'broadcaster',
  });
}

function viewerToken(channelId = CHANNEL_ID): string {
  return signJwt({
    exp: Math.floor(Date.now() / 1000) + 3600,
    channel_id: channelId,
    role: 'viewer',
  });
}

let server: http.Server;
let baseUrl: string;

before(async () => {
  const cachePath = path.join(
    fs.mkdtempSync(path.join(os.tmpdir(), 'poe2-builds-')),
    'icon-cache.json',
  );
  const icons = new Poe2DbIconResolver({ cachePath, enabled: false });
  const app = createApp({
    icons,
    repository: new InMemoryBuildRepository(),
    auth: { secret: TEST_SECRET, allowDevBypass: false },
  });
  server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

interface RequestOptions {
  method?: string;
  token?: string | null;
  body?: unknown;
}

async function request(pathName: string, options: RequestOptions = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.token) headers['x-extension-jwt'] = options.token;
  return fetch(`${baseUrl}${pathName}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

function buildsPath(channelId = CHANNEL_ID, suffix = ''): string {
  return `/api/channel/${channelId}/builds${suffix}`;
}

async function createBuild(
  body: Record<string, unknown>,
  channelId = CHANNEL_ID,
): Promise<ChannelBuildDto> {
  const res = await request(buildsPath(channelId), {
    method: 'POST',
    token: broadcasterToken(channelId),
    body,
  });
  assert.equal(res.status, 201, await res.clone().text());
  return (await res.json()) as ChannelBuildDto;
}

async function listBuilds(channelId = CHANNEL_ID): Promise<BuildListResponse> {
  const res = await request(buildsPath(channelId), { token: broadcasterToken(channelId) });
  assert.equal(res.status, 200);
  return (await res.json()) as BuildListResponse;
}

test('JWT: verifies HS256 token, rejects bad signature, alg and expiry', () => {
  const now = Date.now();
  const valid = signJwt({
    exp: Math.floor(now / 1000) + 60,
    channel_id: CHANNEL_ID,
    role: 'broadcaster',
  });
  assert.equal(verifyTwitchJwt(valid, TEST_SECRET)?.channel_id, CHANNEL_ID);
  assert.equal(verifyTwitchJwt(valid, null), null);
  assert.equal(verifyTwitchJwt(`${valid}x`, TEST_SECRET), null);
  assert.equal(verifyTwitchJwt(valid, Buffer.from('other-secret').toString('base64')), null);

  const expired = signJwt({
    exp: Math.floor(now / 1000) - 60,
    channel_id: CHANNEL_ID,
    role: 'broadcaster',
  });
  assert.equal(verifyTwitchJwt(expired, TEST_SECRET), null);

  const noneAlg = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ exp: Math.floor(now / 1000) + 60 })).toString(
    'base64url',
  );
  assert.equal(verifyTwitchJwt(`${noneAlg}.${body}.`, TEST_SECRET), null);
});

test('POST /builds: creates a build, first build becomes active, list is sorted by updatedAt', async () => {
  const first = await createBuild({
    code: fixtureCode,
    characterName: 'DemoBloodMage',
    poeNinjaUrl: 'https://poe.ninja/ru/poe2/builds/standard/character/acc/name/?x=1#hash',
    note: 'Leveling tips\nSecond line',
    showNote: false,
  });
  assert.equal(first.isActive, true);
  assert.equal(first.characterName, 'DemoBloodMage');
  assert.equal(first.poeNinjaUrl, 'https://poe.ninja/ru/poe2/builds/standard/character/acc/name');
  assert.equal(first.note, 'Leveling tips\nSecond line');
  assert.equal(first.showNote, false);
  assert.equal(first.code, fixtureCode);
  assert.equal(first.summary.className, 'Witch');
  assert.equal(first.summary.ascendancy, 'Blood Mage');
  assert.equal(first.summary.level, 96);
  assert.equal(first.summary.treeVersion, '1_0');

  const second = await createBuild({ code: fixtureCode, characterName: 'Second' });
  assert.equal(second.isActive, false);
  assert.equal(second.showNote, false);
  assert.equal(second.note, undefined);

  const list = await listBuilds();
  assert.equal(list.builds.length, 2);
  assert.deepEqual(
    list.builds.map((build) => build.id),
    [second.id, first.id],
  );
  assert.deepEqual(
    list.builds.map((build) => build.isActive),
    [false, true],
  );
});

test('POST /builds: validates code, field types and limits', async () => {
  const post = (body: unknown) =>
    request(buildsPath(), { method: 'POST', token: broadcasterToken(), body });

  const missingCode = await post({});
  assert.equal(missingCode.status, 400);
  assert.equal(((await missingCode.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_BUILD_INPUT);

  const badCode = await post({ code: '!!! not base64 !!!' });
  assert.equal(badCode.status, 400);
  assert.equal(((await badCode.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_POB_CODE);

  const tooLarge = await post({ code: 'A'.repeat(300 * 1024) });
  assert.equal(tooLarge.status, 413);
  assert.equal(((await tooLarge.json()) as ApiErrorDto).error, ERROR_CODES.POB_TOO_LARGE);

  const oldTree = await post({
    code: encodePobCode(
      `<PathOfBuilding2><Build className="Witch" ascendClassName="Blood Mage" level="90"/><Tree activeSpec="1"><Spec treeVersion="0_5" nodes="52"/></Tree></PathOfBuilding2>`,
    ),
  });
  assert.equal(oldTree.status, 422);
  assert.equal(((await oldTree.json()) as ApiErrorDto).error, ERROR_CODES.UNSUPPORTED_TREE_VERSION);

  const badNameType = await post({ code: fixtureCode, characterName: 42 });
  assert.equal(badNameType.status, 400);
  assert.equal(((await badNameType.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_BUILD_INPUT);

  const longName = await post({ code: fixtureCode, characterName: 'x'.repeat(101) });
  assert.equal(longName.status, 400);
  assert.equal(((await longName.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_BUILD_INPUT);

  const longNote = await post({ code: fixtureCode, note: 'x'.repeat(1001) });
  assert.equal(longNote.status, 400);
  assert.equal(((await longNote.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_BUILD_INPUT);

  const badNinjaUrl = await post({
    code: fixtureCode,
    poeNinjaUrl: 'https://example.com/poe2/builds/a',
  });
  assert.equal(badNinjaUrl.status, 400);
  assert.equal(((await badNinjaUrl.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_BUILD_INPUT);

  const badNinjaPath = await post({
    code: fixtureCode,
    poeNinjaUrl: 'https://poe.ninja/poe2/builds',
  });
  assert.equal(badNinjaPath.status, 400);
  assert.equal(((await badNinjaPath.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_BUILD_INPUT);

  const badNinjaType = await post({ code: fixtureCode, poeNinjaUrl: 42 });
  assert.equal(badNinjaType.status, 400);
  assert.equal(((await badNinjaType.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_BUILD_INPUT);

  const badShowNote = await post({ code: fixtureCode, showNote: 'yes' });
  assert.equal(badShowNote.status, 400);
  assert.equal(((await badShowNote.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_BUILD_INPUT);

  // None of the failed requests were stored.
  assert.equal((await listBuilds()).builds.length, 2);
});

test('PUT /builds/:buildId: replaces fields, clears missing optional ones and re-validates code', async () => {
  const created = await createBuild({
    code: fixtureCode,
    characterName: 'Original',
    poeNinjaUrl: 'https://poe.ninja/poe2/builds/standard/character/acc/name',
    note: 'Private note',
    showNote: false,
  });

  const res = await request(buildsPath(CHANNEL_ID, `/${created.id}`), {
    method: 'PUT',
    token: broadcasterToken(),
    body: { code: fixtureCode, characterName: 'Renamed', showNote: true },
  });
  assert.equal(res.status, 200);
  const updated = (await res.json()) as ChannelBuildDto;
  assert.equal(updated.id, created.id);
  assert.equal(updated.characterName, 'Renamed');
  assert.equal(updated.poeNinjaUrl, undefined);
  assert.equal(updated.note, undefined);
  assert.equal(updated.showNote, true);
  // Replacing a build does not change which build of the channel is active.
  assert.equal(updated.isActive, created.isActive);

  const invalid = await request(buildsPath(CHANNEL_ID, `/${created.id}`), {
    method: 'PUT',
    token: broadcasterToken(),
    body: { code: 'broken' },
  });
  assert.equal(invalid.status, 400);
  assert.equal(((await invalid.json()) as ApiErrorDto).error, ERROR_CODES.INVALID_POB_CODE);

  const missing = await request(buildsPath(CHANNEL_ID, '/does-not-exist'), {
    method: 'PUT',
    token: broadcasterToken(),
    body: { code: fixtureCode },
  });
  assert.equal(missing.status, 404);
  assert.equal(((await missing.json()) as ApiErrorDto).error, ERROR_CODES.BUILD_NOT_FOUND);
});

test('PUT /builds/:buildId: keeps a valid poeNinjaUrl and clears it when omitted', async () => {
  const created = await createBuild({
    code: fixtureCode,
    poeNinjaUrl: 'https://poe.ninja/poe2/builds/standard/character/acc/name',
  });

  const kept = await request(buildsPath(CHANNEL_ID, `/${created.id}`), {
    method: 'PUT',
    token: broadcasterToken(),
    body: {
      code: fixtureCode,
      poeNinjaUrl:
        'https://poe.ninja/poe2/profile/tiltvinenko-6626/conquerorsofwraeclast/character/tiltvinenko_release/?x=1#hash',
    },
  });
  assert.equal(kept.status, 200);
  assert.equal(
    ((await kept.json()) as ChannelBuildDto).poeNinjaUrl,
    'https://poe.ninja/poe2/profile/tiltvinenko-6626/conquerorsofwraeclast/character/tiltvinenko_release',
  );

  const keptLocalized = await request(buildsPath(CHANNEL_ID, `/${created.id}`), {
    method: 'PUT',
    token: broadcasterToken(),
    body: {
      code: fixtureCode,
      poeNinjaUrl:
        'https://poe.ninja/ru/poe2/profile/tiltvinenko-6626/conquerorsofwraeclast/character/tiltvinenko_release/',
    },
  });
  assert.equal(keptLocalized.status, 200);
  assert.equal(
    ((await keptLocalized.json()) as ChannelBuildDto).poeNinjaUrl,
    'https://poe.ninja/ru/poe2/profile/tiltvinenko-6626/conquerorsofwraeclast/character/tiltvinenko_release',
  );

  const cleared = await request(buildsPath(CHANNEL_ID, `/${created.id}`), {
    method: 'PUT',
    token: broadcasterToken(),
    body: { code: fixtureCode },
  });
  assert.equal(cleared.status, 200);
  assert.equal(((await cleared.json()) as ChannelBuildDto).poeNinjaUrl, undefined);
});

test('PUT /builds/:buildId/active: switches active build, is idempotent and channel-scoped', async () => {
  const list = await listBuilds();
  const active = list.builds.find((build) => build.isActive);
  const other = list.builds.find((build) => !build.isActive);
  assert.ok(active);
  assert.ok(other);

  const activate = async (buildId: string, token = broadcasterToken(), channelId = CHANNEL_ID) =>
    request(buildsPath(channelId, `/${buildId}/active`), { method: 'PUT', token });

  const switched = await activate(other.id);
  assert.equal(switched.status, 200);
  const switchedBody = (await switched.json()) as BuildListResponse;
  assert.equal(switchedBody.builds.filter((build) => build.isActive).length, 1);
  assert.equal(switchedBody.builds.find((build) => build.isActive)?.id, other.id);

  const again = await activate(other.id);
  assert.equal(again.status, 200);
  const againBody = (await again.json()) as BuildListResponse;
  assert.equal(againBody.builds.find((build) => build.isActive)?.id, other.id);

  const foreign = await activate(other.id, broadcasterToken(OTHER_CHANNEL_ID), OTHER_CHANNEL_ID);
  assert.equal(foreign.status, 404);
  assert.equal(((await foreign.json()) as ApiErrorDto).error, ERROR_CODES.BUILD_NOT_FOUND);

  const unknown = await activate('missing-id');
  assert.equal(unknown.status, 404);
  assert.equal(((await unknown.json()) as ApiErrorDto).error, ERROR_CODES.BUILD_NOT_FOUND);
});

test('DELETE /builds/:buildId: deleting the active build promotes the newest remaining one', async () => {
  // Fresh channel with three builds: create A, B, C; A becomes active, then update B and C to make them newest.
  const channelId = 'delete-channel';
  const a = await createBuild({ code: fixtureCode, characterName: 'A' }, channelId);
  const b = await createBuild({ code: fixtureCode, characterName: 'B' }, channelId);
  const c = await createBuild({ code: fixtureCode, characterName: 'C' }, channelId);
  const update = (buildId: string, name: string) =>
    request(buildsPath(channelId, `/${buildId}`), {
      method: 'PUT',
      token: broadcasterToken(channelId),
      body: { code: fixtureCode, characterName: name },
    });
  assert.equal((await update(b.id, 'B2')).status, 200);
  assert.equal((await update(c.id, 'C2')).status, 200);
  assert.equal((await update(a.id, 'A2')).status, 200); // A is the newest now and still active

  const del = (buildId: string) =>
    request(buildsPath(channelId, `/${buildId}`), {
      method: 'DELETE',
      token: broadcasterToken(channelId),
    });

  const deletedActive = await del(a.id);
  assert.equal(deletedActive.status, 204);
  let list = await listBuilds(channelId);
  assert.equal(list.builds.length, 2);
  assert.equal(list.builds.find((build) => build.isActive)?.id, c.id);

  assert.equal((await del(c.id)).status, 204);
  list = await listBuilds(channelId);
  assert.equal(list.builds.find((build) => build.isActive)?.id, b.id);

  assert.equal((await del(b.id)).status, 204);
  list = await listBuilds(channelId);
  assert.equal(list.builds.length, 0);

  const viewer = await request(`/api/channel/${channelId}/build`, {
    token: viewerToken(channelId),
  });
  assert.equal(viewer.status, 404);
  assert.equal(((await viewer.json()) as ApiErrorDto).error, ERROR_CODES.NO_BUILD);

  const missing = await del('missing-id');
  assert.equal(missing.status, 404);
  assert.equal(((await missing.json()) as ApiErrorDto).error, ERROR_CODES.BUILD_NOT_FOUND);
});

test('GET /build: returns the active build, hides a private note and shows a public one', async () => {
  const channelId = 'viewer-channel';
  const withHiddenNote = await createBuild(
    {
      code: fixtureCode,
      characterName: 'HiddenNote',
      note: 'Secret note for the streamer',
      showNote: false,
    },
    channelId,
  );

  const fetchViewer = async () => {
    const res = await request(`/api/channel/${channelId}/build`, {
      token: viewerToken(channelId),
    });
    return { res, text: await res.clone().text() };
  };

  const hidden = await fetchViewer();
  assert.equal(hidden.res.status, 200);
  assert.ok(!hidden.text.includes('Secret note for the streamer'));
  const hiddenBuild = JSON.parse(hidden.text) as BuildDto;
  assert.equal(hiddenBuild.meta.characterName, 'HiddenNote');
  assert.equal('note' in hiddenBuild.meta, false);
  assert.equal(hiddenBuild.items.length, 14);
  assert.equal(hiddenBuild.skillGroups.length, 11);
  assert.equal(hiddenBuild.passives.allocatedNodeIds.length, 147);

  const updated = await request(buildsPath(channelId, `/${withHiddenNote.id}`), {
    method: 'PUT',
    token: broadcasterToken(channelId),
    body: { code: fixtureCode, characterName: 'PublicNote', note: 'Public note', showNote: true },
  });
  assert.equal(updated.status, 200);

  const shown = await fetchViewer();
  assert.equal(shown.res.status, 200);
  const shownBuild = JSON.parse(shown.text) as BuildDto;
  assert.equal(shownBuild.meta.note, 'Public note');
  assert.equal(shownBuild.meta.characterName, 'PublicNote');
});

test('GET /build/code: returns the exact active code and follows the active build', async () => {
  const channelId = 'code-channel';
  const secondCode = encodePobCode(
    '<PathOfBuilding2><Build className="Witch" ascendClassName="Blood Mage" level="90"/><Tree activeSpec="1"><Spec treeVersion="1_0" nodes="52"/></Tree></PathOfBuilding2>',
  );
  const first = await createBuild({ code: fixtureCode }, channelId);
  const second = await createBuild({ code: secondCode }, channelId);

  const getCode = () =>
    request(`/api/channel/${channelId}/build/code`, { token: viewerToken(channelId) });

  const initial = await getCode();
  assert.equal(initial.status, 200);
  assert.equal(initial.headers.get('cache-control'), 'no-store');
  assert.deepEqual((await initial.json()) as PobCodeDto, { code: fixtureCode });

  const activated = await request(buildsPath(channelId, `/${second.id}/active`), {
    method: 'PUT',
    token: broadcasterToken(channelId),
  });
  assert.equal(activated.status, 200);

  const switched = await getCode();
  assert.equal(switched.status, 200);
  assert.deepEqual((await switched.json()) as PobCodeDto, { code: secondCode });

  // The parsed viewer response stays unchanged and does not carry the raw code.
  const viewer = await request(`/api/channel/${channelId}/build`, {
    token: viewerToken(channelId),
  });
  assert.equal(viewer.status, 200);
  const viewerText = await viewer.text();
  assert.equal('code' in (JSON.parse(viewerText) as Record<string, unknown>), false);

  // The active build can be removed, leaving no code to return.
  const removed = await request(buildsPath(channelId, `/${second.id}`), {
    method: 'DELETE',
    token: broadcasterToken(channelId),
  });
  assert.equal(removed.status, 204);
  const fallback = await getCode();
  assert.equal(fallback.status, 200);
  assert.deepEqual((await fallback.json()) as PobCodeDto, { code: fixtureCode });

  assert.equal((await request(buildsPath(channelId, `/${first.id}`), {
    method: 'DELETE',
    token: broadcasterToken(channelId),
  })).status, 204);
  const none = await getCode();
  assert.equal(none.status, 404);
  assert.equal(((await none.json()) as ApiErrorDto).error, ERROR_CODES.NO_BUILD);
});

test('GET /build/code: requires a valid token for the channel', async () => {
  const channelId = 'code-auth-channel';
  await createBuild({ code: fixtureCode }, channelId);

  const noToken = await request(`/api/channel/${channelId}/build/code`);
  assert.equal(noToken.status, 401);
  assert.equal(((await noToken.json()) as ApiErrorDto).error, ERROR_CODES.UNAUTHORIZED);

  const foreign = await request(`/api/channel/${channelId}/build/code`, {
    token: viewerToken(OTHER_CHANNEL_ID),
  });
  assert.equal(foreign.status, 403);
  assert.equal(((await foreign.json()) as ApiErrorDto).error, ERROR_CODES.FORBIDDEN);

  const viewer = await request(`/api/channel/${channelId}/build/code`, {
    token: viewerToken(channelId),
  });
  assert.equal(viewer.status, 200);
});

test('auth: 401 without a token, 403 for viewer mutations and foreign channels, broadcaster allowed', async () => {
  const channelId = 'auth-channel';
  const created = await createBuild({ code: fixtureCode }, channelId);

  const noToken = await request(buildsPath(channelId));
  assert.equal(noToken.status, 401);
  assert.equal(((await noToken.json()) as ApiErrorDto).error, ERROR_CODES.UNAUTHORIZED);

  const badToken = await request(buildsPath(channelId), { token: 'not-a-jwt' });
  assert.equal(badToken.status, 401);
  assert.equal(((await badToken.json()) as ApiErrorDto).error, ERROR_CODES.UNAUTHORIZED);

  const expired = await request(buildsPath(channelId), {
    token: signJwt({
      exp: Math.floor(Date.now() / 1000) - 10,
      channel_id: channelId,
      role: 'broadcaster',
    }),
  });
  assert.equal(expired.status, 401);

  const viewerList = await request(buildsPath(channelId), { token: viewerToken(channelId) });
  assert.equal(viewerList.status, 403);
  assert.equal(((await viewerList.json()) as ApiErrorDto).error, ERROR_CODES.FORBIDDEN);

  const viewerCreate = await request(buildsPath(channelId), {
    method: 'POST',
    token: viewerToken(channelId),
    body: { code: fixtureCode },
  });
  assert.equal(viewerCreate.status, 403);
  assert.equal(((await viewerCreate.json()) as ApiErrorDto).error, ERROR_CODES.FORBIDDEN);

  const foreignBroadcaster = await request(buildsPath(channelId), {
    token: broadcasterToken(OTHER_CHANNEL_ID),
  });
  assert.equal(foreignBroadcaster.status, 403);
  assert.equal(((await foreignBroadcaster.json()) as ApiErrorDto).error, ERROR_CODES.FORBIDDEN);

  const foreignDelete = await request(buildsPath(channelId, `/${created.id}`), {
    method: 'DELETE',
    token: broadcasterToken(OTHER_CHANNEL_ID),
  });
  assert.equal(foreignDelete.status, 403);

  const viewerBuild = await request(`/api/channel/${channelId}/build`, {
    token: viewerToken(channelId),
  });
  assert.equal(viewerBuild.status, 200);

  const foreignViewerBuild = await request(`/api/channel/${channelId}/build`, {
    token: viewerToken(OTHER_CHANNEL_ID),
  });
  assert.equal(foreignViewerBuild.status, 403);
  assert.equal(((await foreignViewerBuild.json()) as ApiErrorDto).error, ERROR_CODES.FORBIDDEN);

  const noTokenViewerBuild = await request(`/api/channel/${channelId}/build`);
  assert.equal(noTokenViewerBuild.status, 401);
});

test('dev bypass: allowed for channel "dev" outside production only', async () => {
  const devApp = createApp({
    icons: new Poe2DbIconResolver({
      cachePath: path.join(os.tmpdir(), 'poe2-dev-cache.json'),
      enabled: false,
    }),
    repository: new InMemoryBuildRepository(),
    auth: { secret: null, allowDevBypass: true },
  });
  const devServer = http.createServer(devApp);
  await new Promise<void>((resolve) => devServer.listen(0, '127.0.0.1', resolve));
  const { port } = devServer.address() as AddressInfo;
  const devBase = `http://127.0.0.1:${port}`;
  try {
    const created = await fetch(`${devBase}/api/channel/dev/builds`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: fixtureCode, note: 'dev note', showNote: true }),
    });
    assert.equal(created.status, 201);

    const viewer = await fetch(`${devBase}/api/channel/dev/build`);
    assert.equal(viewer.status, 200);
    const build = (await viewer.json()) as BuildDto;
    assert.equal(build.meta.note, 'dev note');

    // Bypass is limited to the `dev` channel: other channels still require a token.
    const otherChannel = await fetch(`${devBase}/api/channel/other/builds`);
    assert.equal(otherChannel.status, 401);
  } finally {
    await new Promise<void>((resolve) => devServer.close(() => resolve()));
  }
});
