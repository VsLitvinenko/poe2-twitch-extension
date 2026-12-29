import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import {
  ICON_MANIFEST_VERSION,
  iconEntryFileName,
  iconFileExtension,
  iconFileId,
  iconFileName,
  iconPublicUrl,
  readIconManifest,
  type IconManifest,
} from '../src/icons/icon-base.js';
import {
  ICON_RESOLVER_KINDS,
  createIconResolver,
  parseIconResolverKind,
} from '../src/icons/create-icon-resolver.js';
import {
  characterIconKey,
  gemIconKey,
  gemIconName,
  itemIconKey,
  NullIconResolver,
} from '../src/icons/icon-resolver.js';
import { LocalIconResolver } from '../src/icons/local-icon-resolver.js';
import type { LogFields, Logger } from '../src/logger.js';
import {
  collectIconBaseRequests,
  parsePobGeneratedUniques,
  parsePobGems,
  parsePobUniqueBlocks,
  parseTreeClasses,
} from '../../../scripts/lib/icon-base-sources.js';
import {
  POB_SPECIAL_UNIQUE_FILES,
  POB_UNIQUE_FILES,
  buildIconBase,
  looksLikeImage,
  parseIconBaseArgs,
} from '../../../scripts/lib/icon-base-build.mts';

function tempDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function captureLogger(): { logger: Logger; warnings: { msg: string; fields?: LogFields }[] } {
  const warnings: { msg: string; fields?: LogFields }[] = [];
  const logger: Logger = {
    debug() {},
    info() {},
    warn(msg, fields) {
      warnings.push({ msg, fields });
    },
    error() {},
    child() {
      return logger;
    },
  };
  return { logger, warnings };
}

const FAKE_WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);

function writeManifest(manifestPath: string, manifest: unknown): void {
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
}

// ---------------------------------------------------------------------------
// Icon base format helpers
// ---------------------------------------------------------------------------

test('icon base: content-addressed file names and entry validation', () => {
  const url = 'https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/arc.webp';
  const id = iconFileId(url);
  assert.match(id, /^[a-f0-9]{16}$/);
  assert.equal(iconFileId(url), id);
  assert.notEqual(iconFileId(`${url}?v=2`), id);
  assert.equal(iconFileExtension(url), 'webp');
  assert.equal(iconFileExtension('https://cdn.poe2db.tw/image/Art/2DItems/Rings/GoldRing.PNG'), 'png');
  assert.equal(iconFileExtension('https://cdn.poe2db.tw/image/no-extension'), 'webp');
  assert.equal(iconFileExtension('not a url'), 'webp');
  assert.equal(iconFileName(url), `${id}.webp`);
  assert.equal(iconEntryFileName(`files/${id}.webp`), `${id}.webp`);
  assert.equal(iconEntryFileName('files/short.webp'), null);
  assert.equal(iconEntryFileName(`other/${id}.webp`), null);
  assert.equal(iconEntryFileName(`files/${id}.svg`), null);
  assert.equal(iconEntryFileName(`files/../${id}.webp`), null);
});

test('icon base: public URL joins the base URL and normalizes slashes', () => {
  const entry = 'files/0123456789abcdef.webp';
  assert.equal(
    iconPublicUrl('https://poe2tvtiltvinenko.ru', entry),
    'https://poe2tvtiltvinenko.ru/api/icons/0123456789abcdef.webp',
  );
  assert.equal(
    iconPublicUrl('https://poe2tvtiltvinenko.ru/', entry),
    'https://poe2tvtiltvinenko.ru/api/icons/0123456789abcdef.webp',
  );
  assert.equal(
    iconPublicUrl('', entry),
    '/api/icons/0123456789abcdef.webp',
  );
  assert.equal(iconPublicUrl('https://x.test', 'files/../secret'), '');
});

test('icon base: readIconManifest validates the file and logs broken manifests', () => {
  const dir = tempDir('poe2-icon-manifest-');
  const manifestPath = path.join(dir, 'manifest.json');

  // Missing manifest: empty, no warning.
  const quiet = captureLogger();
  assert.deepEqual(readIconManifest(manifestPath, quiet.logger), {});
  assert.equal(quiet.warnings.length, 0);

  // Valid manifest: malformed entries are dropped.
  writeManifest(manifestPath, {
    version: ICON_MANIFEST_VERSION,
    entries: {
      'gem:Arc': 'files/0123456789abcdef.webp',
      'item:Broken': 'files/../escape.webp',
      'item:NotString': 42,
    },
  });
  assert.deepEqual(readIconManifest(manifestPath), {
    'gem:Arc': 'files/0123456789abcdef.webp',
  });

  // Broken JSON.
  const brokenJson = captureLogger();
  fs.writeFileSync(manifestPath, '{not json');
  assert.deepEqual(readIconManifest(manifestPath, brokenJson.logger), {});
  assert.equal(brokenJson.warnings.length, 1);

  // Wrong version.
  const wrongVersion = captureLogger();
  writeManifest(manifestPath, {
    version: ICON_MANIFEST_VERSION + 1,
    entries: { 'gem:Arc': 'files/0123456789abcdef.webp' },
  });
  assert.deepEqual(readIconManifest(manifestPath, wrongVersion.logger), {});
  assert.equal(wrongVersion.warnings.length, 1);

  // Entries must be an object.
  const badEntries = captureLogger();
  writeManifest(manifestPath, { version: ICON_MANIFEST_VERSION, entries: [] });
  assert.deepEqual(readIconManifest(manifestPath, badEntries.logger), {});
  assert.equal(badEntries.warnings.length, 1);
});

// ---------------------------------------------------------------------------
// LocalIconResolver / factory / config
// ---------------------------------------------------------------------------

test('LocalIconResolver: serves manifest entries with the configured base URL and returns null on misses', async () => {
  const dir = tempDir('poe2-local-icons-');
  const manifestPath = path.join(dir, 'manifest.json');
  writeManifest(manifestPath, {
    version: ICON_MANIFEST_VERSION,
    entries: {
      'gem:Arc': 'files/aaaaaaaaaaaaaaaa.webp',
      'item:Gold Ring': 'files/bbbbbbbbbbbbbbbb.png',
      'character:witch|blood mage': 'files/cccccccccccccccc.webp',
    },
  });

  const resolver = new LocalIconResolver({
    manifestPath,
    baseUrl: 'https://poe2tvtiltvinenko.ru/',
  });
  assert.equal(resolver.size, 3);

  const icons = await resolver.resolveAll([
    { key: gemIconKey('Arc'), kind: 'gem', queries: ['Arc'] },
    { key: itemIconKey('Gold Ring'), kind: 'item', queries: ['Gold Ring'] },
    {
      key: characterIconKey('Witch', 'Blood Mage'),
      kind: 'character',
      className: 'Witch',
      ascendancy: 'Blood Mage',
    },
    { key: gemIconKey('Missing'), kind: 'gem', queries: ['Missing'] },
    {
      key: characterIconKey('Witch', 'Unknown'),
      kind: 'character',
      className: 'Witch',
      ascendancy: 'Unknown',
    },
  ]);

  assert.equal(
    icons.get('gem:Arc'),
    'https://poe2tvtiltvinenko.ru/api/icons/aaaaaaaaaaaaaaaa.webp',
  );
  assert.equal(
    icons.get('item:Gold Ring'),
    'https://poe2tvtiltvinenko.ru/api/icons/bbbbbbbbbbbbbbbb.png',
  );
  assert.equal(
    icons.get('character:witch|blood mage'),
    'https://poe2tvtiltvinenko.ru/api/icons/cccccccccccccccc.webp',
  );
  assert.equal(icons.get('gem:Missing'), null);
  assert.equal(icons.get('character:witch|unknown'), null);

  // Empty base URL produces root-relative URLs.
  const relative = new LocalIconResolver({ manifestPath });
  const relativeIcons = await relative.resolveAll([
    { key: gemIconKey('Arc'), kind: 'gem', queries: ['Arc'] },
  ]);
  assert.equal(relativeIcons.get('gem:Arc'), '/api/icons/aaaaaaaaaaaaaaaa.webp');

  // Empty request list.
  assert.equal((await relative.resolveAll([])).size, 0);
});

test('LocalIconResolver: missing or broken manifest resolves everything to null with a warning', async () => {
  const dir = tempDir('poe2-local-icons-empty-');
  const missing = new LocalIconResolver({
    manifestPath: path.join(dir, 'missing.json'),
    baseUrl: 'https://x.test',
  });
  assert.equal(missing.size, 0);
  const icons = await missing.resolveAll([
    { key: gemIconKey('Arc'), kind: 'gem', queries: ['Arc'] },
  ]);
  assert.equal(icons.get('gem:Arc'), null);

  const manifestPath = path.join(dir, 'manifest.json');
  fs.writeFileSync(manifestPath, 'not json');
  const captured = captureLogger();
  const broken = new LocalIconResolver({ manifestPath, logger: captured.logger });
  assert.equal(broken.size, 0);
  const brokenIcons = await broken.resolveAll([
    { key: itemIconKey('Gold Ring'), kind: 'item', queries: ['Gold Ring'] },
  ]);
  assert.equal(brokenIcons.get('item:Gold Ring'), null);
  assert.equal(captured.warnings.length, 1);
});

test('createIconResolver: local kind and ICON_RESOLVER parsing', () => {
  assert.ok(ICON_RESOLVER_KINDS.includes('local'));
  assert.equal(parseIconResolverKind('local'), 'local');
  assert.equal(parseIconResolverKind('  LOCAL  '), 'local');
  assert.equal(parseIconResolverKind(undefined), 'poe2wiki');
  assert.equal(parseIconResolverKind(''), 'poe2wiki');
  assert.throws(() => parseIconResolverKind('nope'), /"poe2wiki", "poe2db", "local" or "none"/);

  const dir = tempDir('poe2-create-resolver-');
  const manifestPath = path.join(dir, 'manifest.json');
  writeManifest(manifestPath, {
    version: ICON_MANIFEST_VERSION,
    entries: { 'gem:Arc': 'files/aaaaaaaaaaaaaaaa.webp' },
  });

  const local = createIconResolver('local', undefined, {
    iconsBaseUrl: 'https://poe2tvtiltvinenko.ru',
    manifestPath,
  });
  assert.ok(local instanceof LocalIconResolver);
  assert.ok(createIconResolver('none') instanceof NullIconResolver);
  return local
    .resolveAll([{ key: gemIconKey('Arc'), kind: 'gem', queries: ['Arc'] }])
    .then((icons) => {
      assert.equal(
        icons.get('gem:Arc'),
        'https://poe2tvtiltvinenko.ru/api/icons/aaaaaaaaaaaaaaaa.webp',
      );
    });
});

test('config: ICON_RESOLVER=local and ICONS_BASE_URL', () => {
  const config = loadConfig({
    ICON_RESOLVER: 'local',
    ICONS_BASE_URL: ' https://poe2tvtiltvinenko.ru/// ',
  } as NodeJS.ProcessEnv);
  assert.equal(config.iconResolver, 'local');
  assert.equal(config.iconsBaseUrl, 'https://poe2tvtiltvinenko.ru');

  const defaults = loadConfig({} as NodeJS.ProcessEnv);
  assert.equal(defaults.iconResolver, 'poe2wiki');
  assert.equal(defaults.iconsBaseUrl, '');
});

// ---------------------------------------------------------------------------
// GET /api/icons/:file
// ---------------------------------------------------------------------------

test('GET /api/icons/:file serves icon files with immutable caching and rejects bad names', async () => {
  const filesDir = tempDir('poe2-icon-files-');
  const fileName = '0123456789abcdef.webp';
  fs.writeFileSync(path.join(filesDir, fileName), FAKE_WEBP);
  fs.writeFileSync(path.join(filesDir, 'manifest.json'), '{}');

  const app = createApp({ icons: new NullIconResolver(), iconFilesDir: filesDir });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const ok = await fetch(`${baseUrl}/api/icons/${fileName}`);
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get('content-type') ?? '', /image\/webp/);
    assert.equal(ok.headers.get('cache-control'), 'public, max-age=31536000, immutable');
    assert.deepEqual(new Uint8Array(await ok.arrayBuffer()), FAKE_WEBP);

    for (const bad of [
      'ffffffffffffffff.webp', // valid name, missing file
      'manifest.json', // not content-addressed
      'short.webp',
      '0123456789abcdef.svg',
      '..%2Fmanifest.json',
      '%2e%2e%2fmanifest.json',
      '0123456789abcdef.webp/extra',
    ]) {
      const res = await fetch(`${baseUrl}/api/icons/${bad}`);
      assert.equal(res.status, 404, `expected 404 for ${bad}`);
      const body = (await res.json()) as { error: string };
      assert.equal(body.error, 'NOT_FOUND');
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

// ---------------------------------------------------------------------------
// scripts/lib/icon-base-sources
// ---------------------------------------------------------------------------

test('parseTreeClasses: reads class and ascendancy names', () => {
  const classes = parseTreeClasses({
    classes: [
      { name: 'Witch', ascendancies: [{ name: 'Blood Mage' }, { name: '' }, {}] },
      { name: '  ' },
      { ascendancies: [{ name: 'No Class' }] },
      { name: 'Ranger', ascendancies: 'nope' },
    ],
  });
  assert.deepEqual(classes, [
    { name: 'Witch', ascendancies: [{ name: 'Blood Mage' }] },
    { name: 'Ranger', ascendancies: [] },
  ]);
  assert.deepEqual(parseTreeClasses(null), []);
  assert.deepEqual(parseTreeClasses({}), []);
});

test('parsePobUniqueBlocks: name, base type and metadata lines', () => {
  const lua = `-- Item data
return {
-- Ring
[[
Andvarius
Gold Ring
Implicits: 1
+10 to Strength
]],[[
The Auspex
Exquisite Vest
Version: Pre 1.0.0
Version: Current
League: Runes of Aldur
]],[[
Hand of Wisdom and Action
Variant: Pre 0.2.0
Variant: Current
Source: Drops from unique{Xesht, We That Are One}
{variant:1}Furtive Wraps
{variant:2}Spiral Wraps
+15 to Dexterity
]],[[
Nameless Thing
Requires Level 20
]],
}`;
  assert.deepEqual(parsePobUniqueBlocks(lua), [
    { name: 'Andvarius', baseType: 'Gold Ring' },
    { name: 'The Auspex', baseType: 'Exquisite Vest' },
    { name: 'Hand of Wisdom and Action', baseType: 'Furtive Wraps' },
    { name: 'Nameless Thing', baseType: '' },
  ]);
  assert.deepEqual(parsePobUniqueBlocks('return {\n}'), []);
});

test('parsePobGeneratedUniques: reads uniques built as Lua tables, ignores helper tables', () => {
  const lua = `data.uniques.generated = { }

local excludedItemKeystones = {
	"Acrobatics",
	"Dance with Death",
}

do
	local against = {
		"Against the Darkness",
		"Time-Lost Diamond",
		"Source: Drops from unique{Zarokh, the Temporal}",
	}
	table.insert(against, "Radius: Small")
	table.insert(data.uniques.generated, table.concat(against, "\\n"))
end

do
	local megalomaniac = {
		"Megalomaniac",
		"Diamond",
		"Source: Drops from unique{Kosis, The Revelation}",
		"Limited to: 1",
	}
	local megalomaniacMods = {}
	for _, node in pairs(nodes) do
		if node.isNotable == true and node.recipe then
			table.insert(megalomaniacMods, node)
		end
	end
	table.insert(data.uniques.generated, table.concat(megalomaniac, "\\n"))
end

do
	local loreweave = {
		"Loreweave",
		"Ornate Ringmail",
	}
	local baseModNames = {
		"UniqueAddedPhysicalDamage1BigRange",
		"UniqueIncreasedAccuracy1BigRange",
	}
	table.insert(loreweave, "Variant: Test")
	table.insert(data.uniques.generated, table.concat(loreweave, "\\n"))
end`;
  assert.deepEqual(parsePobGeneratedUniques(lua), [
    { name: 'Against the Darkness', baseType: 'Time-Lost Diamond' },
    { name: 'Megalomaniac', baseType: 'Diamond' },
    { name: 'Loreweave', baseType: 'Ornate Ringmail' },
  ]);
  assert.deepEqual(parsePobGeneratedUniques('return {\n}'), []);
  assert.deepEqual(parsePobGeneratedUniques('local x = {\n\t"X",\n\t"Y",\n}'), []);
});

test('gemIconName: templated minion gems map to their base gem icon', () => {
  assert.equal(gemIconName('Companion: Zekoa, the Headcrusher'), 'Tame Beast');
  assert.equal(gemIconName('Companion: Plague Harvester'), 'Tame Beast');
  assert.equal(gemIconName('Spectre: Skeleton Sniper'), 'Bind Spectre');
  assert.equal(gemIconName('Soul Crystal: The Unborn Lich'), 'His Grave Command');
  assert.equal(gemIconName('  Arc  '), 'Arc');
  assert.equal(gemIconName('Tame Beast'), 'Tame Beast');
});

test('parsePobGems: parses gem names, base types and families', () => {
  const lua = `-- Gem data
return {
	["Metadata/Items/Gems/SkillGemArc"] = {
		name = "Arc",
		baseTypeName = "Arc",
		gameId = "Metadata/Items/Gems/SkillGemArc",
		grantedEffectId = "ArcPlayer",
	},
	["Metadata/Items/Gems/SupportGemFire"] = {
		name = "Fire Infusion",
		baseTypeName = "Fire Infusion",
		gemFamily = "Fire",
	},
	["Metadata/Items/Gems/SkillGemQuoted"] = {
		name = "Quoted \\"Gem\\"",
		baseTypeName = "",
	},
}`;
  assert.deepEqual(parsePobGems(lua), [
    { name: 'Arc', baseTypeName: 'Arc', gemFamily: null },
    { name: 'Fire Infusion', baseTypeName: 'Fire Infusion', gemFamily: 'Fire' },
    { name: 'Quoted "Gem"', baseTypeName: null, gemFamily: null },
  ]);
  assert.deepEqual(parsePobGems('return {}'), []);
});

test('collectIconBaseRequests: mirrors the runtime icon requests', () => {
  const requests = collectIconBaseRequests({
    classes: [{ name: 'Witch', ascendancies: [{ name: 'Blood Mage' }] }],
    itemBases: ['Gold Ring', 'Runeforged Gold Ring', '  '],
    uniques: [
      { name: 'Andvarius', baseType: 'Gold Ring' },
      { name: 'Andvarius', baseType: 'Gold Ring' },
    ],
    gems: [
      { name: 'Arc', baseTypeName: 'Arc', gemFamily: null },
      { name: 'Arc', baseTypeName: 'Arc', gemFamily: null },
      { name: 'Fire Infusion', baseTypeName: 'Fire Infusion', gemFamily: 'Fire' },
      { name: 'Skill {0}', baseTypeName: null, gemFamily: null },
    ],
  });

  assert.deepEqual(requests, [
    {
      key: characterIconKey('Witch', ''),
      kind: 'character',
      className: 'Witch',
      ascendancy: '',
    },
    {
      key: characterIconKey('Witch', 'Blood Mage'),
      kind: 'character',
      className: 'Witch',
      ascendancy: 'Blood Mage',
    },
    // Runic-prefixed bases map to the ordinary base key with the prefixed page as fallback.
    { key: itemIconKey('Gold Ring'), kind: 'item', queries: ['Gold Ring', 'Runeforged Gold Ring'] },
    { key: itemIconKey('Andvarius'), kind: 'item', queries: ['Andvarius', 'Gold Ring'] },
    { key: gemIconKey('Arc'), kind: 'gem', queries: ['Arc'] },
    {
      key: gemIconKey('Fire Infusion'),
      kind: 'gem',
      queries: ['Fire Infusion', 'Fire'],
    },
  ]);
});

test('collectIconBaseRequests: templated minion gems add their base gem requests', () => {
  const requests = collectIconBaseRequests({
    classes: [],
    itemBases: [],
    uniques: [],
    gems: [
      { name: 'Companion: {0}', baseTypeName: 'Companion: {0}', gemFamily: null },
      { name: 'Spectre: {0}', baseTypeName: 'Spectre: {0}', gemFamily: null },
      { name: 'Soul Crystal: {0}', baseTypeName: 'Soul Crystal: {0}', gemFamily: null },
    ],
  });

  assert.deepEqual(requests, [
    { key: gemIconKey('Tame Beast'), kind: 'gem', queries: ['Tame Beast'] },
    { key: gemIconKey('Bind Spectre'), kind: 'gem', queries: ['Bind Spectre'] },
    { key: gemIconKey('His Grave Command'), kind: 'gem', queries: ['His Grave Command'] },
  ]);
});

// ---------------------------------------------------------------------------
// scripts/lib/icon-base-build
// ---------------------------------------------------------------------------

test('looksLikeImage: recognizes webp/png/jpeg/gif magic bytes', () => {
  assert.equal(looksLikeImage(FAKE_WEBP), true);
  assert.equal(looksLikeImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d])), true);
  assert.equal(looksLikeImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), true);
  assert.equal(looksLikeImage(new TextEncoder().encode('GIF89a')), true);
  assert.equal(looksLikeImage(new TextEncoder().encode('<html>')), false);
  assert.equal(looksLikeImage(new Uint8Array([0x52, 0x49])), false);
});

test('parseIconBaseArgs: flags, values and validation', () => {
  assert.deepEqual(parseIconBaseArgs([]), {
    help: false,
    concurrency: 4,
    refresh: false,
    dryRun: false,
    only: null,
  });
  assert.deepEqual(parseIconBaseArgs(['--only=gem,item', '--concurrency', '8', '--refresh']), {
    help: false,
    concurrency: 8,
    refresh: true,
    dryRun: false,
    only: ['gem', 'item'],
  });
  assert.deepEqual(parseIconBaseArgs(['--only', 'character', '--dry-run', '--concurrency=2']), {
    help: false,
    concurrency: 2,
    refresh: false,
    dryRun: true,
    only: ['character'],
  });
  assert.equal(parseIconBaseArgs(['--only=gem,gem']).only?.length, 1);
  assert.equal(parseIconBaseArgs(['-h']).help, true);
  assert.equal(parseIconBaseArgs(['--help']).help, true);

  assert.throws(() => parseIconBaseArgs(['--nope']), /Unknown argument/);
  assert.throws(() => parseIconBaseArgs(['--concurrency=0']), /Invalid --concurrency/);
  assert.throws(() => parseIconBaseArgs(['--concurrency=abc']), /Invalid --concurrency/);
  assert.throws(() => parseIconBaseArgs(['--concurrency']), /requires a value/);
  assert.throws(() => parseIconBaseArgs(['--only=weapon']), /Invalid --only/);
  assert.throws(() => parseIconBaseArgs(['--only=']), /at least one kind/);
});

const POB_TEST_BASE = 'https://pob.test/Data';

const TREE_JSON = JSON.stringify({
  classes: [{ name: 'Witch', ascendancies: [{ name: 'Blood Mage' }] }],
});

const GEMS_LUA = `return {
	["Metadata/Items/Gems/SkillGemArc"] = {
		name = "Arc",
		baseTypeName = "Arc",
		grantedEffectId = "ArcPlayer",
	},
	["Metadata/Items/Gems/SupportGemFire"] = {
		name = "Fire Infusion",
		baseTypeName = "Fire Infusion",
		gemFamily = "Fire",
	},
}`;

const RING_LUA = `return {
[[
Test Ring
Gold Ring
Implicits: 1
+10 to Strength
]],
}`;

const GENERATED_LUA = `data.uniques.generated = { }

do
	local megalomaniac = {
		"Megalomaniac",
		"Diamond",
		"Source: Drops from unique{Kosis, The Revelation}",
	}
	table.insert(megalomaniac, "Corrupted")
	table.insert(data.uniques.generated, table.concat(megalomaniac, "\\n"))
end`;

const POE2DB_PAGES: Record<string, string> = {
  Arc: '<img class="gemSkill" src="https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/arc.webp">',
  Fire_Infusion:
    '<img class="gemSkill" src="https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/fireinfusion.webp">',
  Test_Ring:
    '<meta property="og:image" content="https://cdn.poe2db.tw/image/Art/2DItems/Rings/testring.webp">',
  Megalomaniac:
    '<meta property="og:image" content="https://cdn.poe2db.tw/image/Art/2DItems/Jewels/DeliriumJewel.webp">',
  Gold_Ring:
    '<meta property="og:image" content="https://cdn.poe2db.tw/image/Art/2DItems/Rings/GoldRing.webp">',
  Bad_Base:
    '<meta property="og:image" content="https://cdn.poe2db.tw/image/Art/2DItems/Rings/bad.webp">',
};

interface FakeFetchState {
  pobFetches: string[];
  pageFetches: number;
  cdnFetches: number;
}

function createFakeFetch(state: FakeFetchState): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url.startsWith(POB_TEST_BASE)) {
      state.pobFetches.push(url);
      if (url.endsWith('/Gems.lua')) return new Response(GEMS_LUA, { status: 200 });
      if (url.endsWith('/Uniques/ring.lua')) return new Response(RING_LUA, { status: 200 });
      if (url.endsWith('/Uniques/Special/Generated.lua')) {
        return new Response(GENERATED_LUA, { status: 200 });
      }
      if (url.includes('/Uniques/')) return new Response('return {\n}\n', { status: 200 });
      return new Response('', { status: 404 });
    }
    if (url.startsWith('https://poe2db.tw/us/')) {
      state.pageFetches++;
      const slug = decodeURIComponent(url.slice('https://poe2db.tw/us/'.length));
      const html = POE2DB_PAGES[slug];
      if (!html) return new Response('not found', { status: 404 });
      return new Response(html, { status: 200, headers: { 'content-type': 'text/html' } });
    }
    if (url.startsWith('https://cdn.poe2db.tw/')) {
      state.cdnFetches++;
      if (url.endsWith('/bad.webp')) {
        return new Response('<html>nope</html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      }
      return new Response(FAKE_WEBP, { status: 200, headers: { 'content-type': 'image/webp' } });
    }
    return new Response('', { status: 404 });
  }) as typeof fetch;
}

function createBuildFixture(options: { itemBases?: string[] } = {}) {
  const root = tempDir('poe2-icon-build-');
  const treePath = path.join(root, 'tree.json');
  const itemBasesPath = path.join(root, 'item-bases.json');
  const baseDir = path.join(root, 'icons');
  const cachePath = path.join(root, 'icon-cache.json');
  fs.writeFileSync(treePath, TREE_JSON);
  fs.writeFileSync(
    itemBasesPath,
    JSON.stringify(options.itemBases ?? ['Gold Ring', 'Runeforged Gold Ring', 'Missing Base']),
  );
  const state: FakeFetchState = { pobFetches: [], pageFetches: 0, cdnFetches: 0 };
  const fetchImpl = createFakeFetch(state);
  const buildOptions = {
    treePath,
    itemBasesPath,
    baseDir,
    cachePath,
    pobBaseUrl: POB_TEST_BASE,
    fetchImpl,
    concurrency: 2,
  };
  return { root, baseDir, manifestPath: path.join(baseDir, 'manifest.json'), filesDir: path.join(baseDir, 'files'), cachePath, state, buildOptions };
}

function readManifestFile(manifestPath: string): IconManifest {
  return JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as IconManifest;
}

test('buildIconBase: downloads icons, writes the manifest and is incremental', async () => {
  const fixture = createBuildFixture();
  const summary = await buildIconBase(fixture.buildOptions);

  assert.equal(summary.requests, 8);
  assert.equal(summary.found, 7);
  assert.equal(summary.misses, 1);
  assert.equal(summary.downloaded, 7);
  assert.equal(summary.cached, 0);
  assert.equal(summary.errors, 0);
  assert.equal(summary.entries, 7);
  assert.equal(summary.removedFiles, 0);

  const manifest = readManifestFile(fixture.manifestPath);
  assert.equal(manifest.version, ICON_MANIFEST_VERSION);
  assert.ok(typeof manifest.generatedAt === 'string' && manifest.generatedAt.length > 0);
  assert.deepEqual(Object.keys(manifest.entries), [
    'character:witch|',
    'character:witch|blood mage',
    'gem:Arc',
    'gem:Fire Infusion',
    'item:Gold Ring',
    'item:Megalomaniac',
    'item:Test Ring',
  ]);
  const expectEntry = (key: string, url: string) => {
    assert.equal(manifest.entries[key], `files/${iconFileName(url)}`);
    assert.deepEqual(
      new Uint8Array(fs.readFileSync(path.join(fixture.filesDir, iconFileName(url)))),
      FAKE_WEBP,
    );
  };
  expectEntry('character:witch|', 'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconIntFour.webp');
  expectEntry(
    'character:witch|blood mage',
    'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconIntFour_Witch2.webp',
  );
  expectEntry('gem:Arc', 'https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/arc.webp');
  expectEntry(
    'gem:Fire Infusion',
    'https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/fireinfusion.webp',
  );
  expectEntry('item:Gold Ring', 'https://cdn.poe2db.tw/image/Art/2DItems/Rings/GoldRing.webp');
  expectEntry('item:Test Ring', 'https://cdn.poe2db.tw/image/Art/2DItems/Rings/testring.webp');
  expectEntry('item:Megalomaniac', 'https://cdn.poe2db.tw/image/Art/2DItems/Jewels/DeliriumJewel.webp');
  assert.equal(fs.readdirSync(fixture.filesDir).length, 7);

  // LocalIconResolver serves the built base.
  const resolver = new LocalIconResolver({
    manifestPath: fixture.manifestPath,
    baseUrl: 'https://poe2tvtiltvinenko.ru',
  });
  assert.equal(resolver.size, 7);
  const icons = await resolver.resolveAll([
    { key: gemIconKey('Arc'), kind: 'gem', queries: ['Arc'] },
    { key: gemIconKey('Missing Base'), kind: 'gem', queries: ['Missing Base'] },
  ]);
  assert.equal(
    icons.get('gem:Arc'),
    `https://poe2tvtiltvinenko.ru/api/icons/${iconFileName('https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/arc.webp')}`,
  );
  assert.equal(icons.get('gem:Missing Base'), null);

  // Second run: resolver cache and existing files make it a no-op (no page or CDN requests).
  const pagesAfterFirst = fixture.state.pageFetches;
  const cdnAfterFirst = fixture.state.cdnFetches;
  const second = await buildIconBase(fixture.buildOptions);
  assert.equal(fixture.state.pageFetches, pagesAfterFirst);
  assert.equal(fixture.state.cdnFetches, cdnAfterFirst);
  assert.equal(second.downloaded, 0);
  assert.equal(second.cached, 7);
  assert.equal(second.found, 7);
  assert.equal(second.misses, 1);
  assert.equal(second.errors, 0);
  assert.equal(second.removedFiles, 0);
  assert.deepEqual(readManifestFile(fixture.manifestPath).entries, manifest.entries);

  // `--only=gem` keeps the other kinds and removes unreferenced files.
  const orphan = path.join(fixture.filesDir, 'ffffffffffffffff.webp');
  fs.writeFileSync(orphan, FAKE_WEBP);
  const pobBeforeOnly = fixture.state.pobFetches.length;
  const gemOnly = await buildIconBase({ ...fixture.buildOptions, only: ['gem'] });
  assert.equal(gemOnly.requests, 2);
  assert.equal(gemOnly.downloaded, 0);
  assert.equal(gemOnly.cached, 2);
  assert.equal(gemOnly.removedFiles, 1);
  assert.equal(fs.existsSync(orphan), false);
  // Gem-only rebuild does not download PoB unique files.
  assert.deepEqual(
    fixture.state.pobFetches.slice(pobBeforeOnly).map((url) => path.posix.basename(url)),
    ['Gems.lua'],
  );
  const afterOnly = readManifestFile(fixture.manifestPath);
  assert.deepEqual(Object.keys(afterOnly.entries), Object.keys(manifest.entries));

  // `--refresh` re-fetches the poe2db pages even though a cache exists.
  const pagesBeforeRefresh = fixture.state.pageFetches;
  const refreshed = await buildIconBase({
    ...fixture.buildOptions,
    only: ['gem'],
    refresh: true,
  });
  assert.equal(refreshed.requests, 2);
  assert.equal(fixture.state.pageFetches - pagesBeforeRefresh, 2);
  assert.equal(refreshed.cached, 2);
});

test('buildIconBase: dry run resolves without downloading or writing', async () => {
  const fixture = createBuildFixture();
  const summary = await buildIconBase({ ...fixture.buildOptions, dryRun: true });

  assert.equal(summary.requests, 8);
  assert.equal(summary.found, 7);
  assert.equal(summary.misses, 1);
  assert.equal(summary.downloaded, 0);
  assert.equal(summary.wouldDownload, 7);
  assert.equal(summary.errors, 0);
  assert.equal(summary.entries, 7);
  // Characters come from static maps; only the 6 item/gem requests hit poe2db pages.
  assert.equal(fixture.state.pageFetches, 6);
  assert.equal(fixture.state.cdnFetches, 0);
  assert.equal(fs.existsSync(fixture.manifestPath), false);
  assert.equal(fs.existsSync(fixture.filesDir), false);
});

test('buildIconBase: non-image responses are reported as errors and not stored', async () => {
  const fixture = createBuildFixture({ itemBases: ['Bad Base'] });
  const summary = await buildIconBase({ ...fixture.buildOptions, only: ['item'] });

  // The unique from ring.lua and the generated unique resolve; the base with a non-image CDN response does not.
  assert.equal(summary.requests, 3);
  assert.equal(summary.found, 3);
  assert.equal(summary.downloaded, 2);
  assert.equal(summary.errors, 1);
  assert.equal(summary.entries, 2);
  assert.deepEqual(Object.keys(readManifestFile(fixture.manifestPath).entries), [
    'item:Megalomaniac',
    'item:Test Ring',
  ]);
  assert.deepEqual(fs.readdirSync(fixture.filesDir).sort(), [
    iconFileName('https://cdn.poe2db.tw/image/Art/2DItems/Jewels/DeliriumJewel.webp'),
    iconFileName('https://cdn.poe2db.tw/image/Art/2DItems/Rings/testring.webp'),
  ].sort());
});

test('POB_UNIQUE_FILES: covers the PoB unique slot files', () => {
  assert.ok(POB_UNIQUE_FILES.includes('ring'));
  assert.ok(POB_UNIQUE_FILES.includes('body'));
  assert.ok(POB_UNIQUE_FILES.includes('wand'));
  assert.equal(new Set(POB_UNIQUE_FILES).size, POB_UNIQUE_FILES.length);
});

test('POB_SPECIAL_UNIQUE_FILES: includes generated uniques', () => {
  assert.ok(POB_SPECIAL_UNIQUE_FILES.includes('Generated'));
  assert.equal(new Set(POB_SPECIAL_UNIQUE_FILES).size, POB_SPECIAL_UNIQUE_FILES.length);
});

test('data/icons: committed icon base is consistent (entries exist, no orphan files)', () => {
  const baseDir = path.join(import.meta.dirname, '..', '..', '..', 'data', 'icons');
  const manifestPath = path.join(baseDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) return;

  const manifest = readManifestFile(manifestPath);
  assert.equal(manifest.version, ICON_MANIFEST_VERSION);
  const filesDir = path.join(baseDir, 'files');
  const referenced = new Set<string>();
  for (const [key, entry] of Object.entries(manifest.entries)) {
    const fileName = iconEntryFileName(entry);
    assert.ok(fileName, `invalid entry for ${key}: ${entry}`);
    const stat = fs.statSync(path.join(filesDir, fileName));
    assert.ok(stat.size > 0, `empty file for ${key}: ${fileName}`);
    referenced.add(fileName);
  }
  const orphans = fs.readdirSync(filesDir).filter((file) => !referenced.has(file));
  assert.deepEqual(orphans, []);
});
