import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { test } from 'node:test';
import { ERROR_CODES, type BuildDto, type TreeDataDto } from '@poe2-twitch/shared';
import { decodePobCode, encodePobCode } from '../src/pob/decode.js';
import { PobError } from '../src/pob/errors.js';
import { parseItemText } from '../src/pob/items.js';
import { resolveAllocatedJewelSockets } from '../src/pob/jewel-sockets.js';
import { applyIcons, collectIconRequests, parseBuild } from '../src/pob/parse.js';
import { normalizeImportRequest } from '../src/pob/request.js';
import { parsePobXml } from '../src/pob/xml.js';

const fixturePath = path.join(import.meta.dirname, 'fixtures', 'pob-code.txt');
const fixtureCode = fs.readFileSync(fixturePath, 'utf8').trim();
const fixtureXml = decodePobCode(fixtureCode);

function expectPobError(fn: () => unknown, code: string): PobError {
  try {
    fn();
  } catch (err) {
    assert.ok(err instanceof PobError, `expected PobError, got ${String(err)}`);
    assert.equal(err.code, code);
    return err;
  }
  assert.fail('expected PobError to be thrown');
}

test('decode: fixture PoB code inflates to PathOfBuilding2 XML', () => {
  assert.match(fixtureXml, /<PathOfBuilding2[\s>]/);
  assert.ok(fixtureXml.length > 10_000);
});

test('decode: rejects empty, malformed, non-PoB and oversized payloads', () => {
  expectPobError(() => decodePobCode('   '), ERROR_CODES.INVALID_POB_CODE);
  expectPobError(() => decodePobCode('not valid base64!!!'), ERROR_CODES.INVALID_POB_CODE);
  expectPobError(
    () => decodePobCode(zlib.deflateSync(Buffer.from('<NotPoB/>')).toString('base64url')),
    ERROR_CODES.INVALID_POB_CODE,
  );
  expectPobError(() => decodePobCode('A'.repeat(300 * 1024)), ERROR_CODES.POB_TOO_LARGE);

  // Valid PoB XML that inflates beyond the 5 MB XML limit.
  const huge = `<PathOfBuilding2>${'x'.repeat(6 * 1024 * 1024)}</PathOfBuilding2>`;
  const hugeCode = encodePobCode(huge);
  expectPobError(() => decodePobCode(hugeCode), ERROR_CODES.POB_TOO_LARGE);
});

test('decode: accepts whitespace-wrapped codes', () => {
  const wrapped = `${fixtureCode.slice(0, 100)}\n${fixtureCode.slice(100)}`;
  assert.equal(decodePobCode(wrapped), fixtureXml);
});

test('request: validates code and characterName', () => {
  expectPobError(() => normalizeImportRequest(null), ERROR_CODES.INVALID_POB_CODE);
  expectPobError(() => normalizeImportRequest([]), ERROR_CODES.INVALID_POB_CODE);
  expectPobError(() => normalizeImportRequest({}), ERROR_CODES.INVALID_POB_CODE);
  expectPobError(() => normalizeImportRequest({ code: '  ' }), ERROR_CODES.INVALID_POB_CODE);
  expectPobError(
    () => normalizeImportRequest({ code: 'abc', characterName: 42 }),
    ERROR_CODES.INVALID_POB_CODE,
  );

  assert.deepEqual(normalizeImportRequest({ code: 'abc' }), { code: 'abc' });
  assert.deepEqual(
    normalizeImportRequest({ code: 'abc', characterName: '  Demo  ' }),
    { code: 'abc', characterName: 'Demo' },
  );
});

test('parseItemText: unique item with implicits, runes, sockets, grants and corruption', () => {
  const item = parseItemText(`
Rarity: UNIQUE
Screamcatcher
Roaring Staff
Unique ID: abc
Item Level: 53
Quality: 20
Sockets: S S
Rune: Hedgewitch Assandra's Rune of Wisdom
Rune: Perfect Iron Rune
LevelReq: 50
Implicits: 7
{enchant}{rune}60% increased Spell Damage
{enchant}{rune}+1 to Level of all Spell Skills
{enchant}{rune}Bonded: Archon recovery period expires 30% faster
{enchant}{rune}Bonded: 15% increased Immobilisation Buildup
{tags:elemental,lightning,ailment}{enchant}{range:0.1}(20-30)% increased chance to Shock
Grants Skill: Level 20 Unleash
Grants Skill: Level 20 Eternal Screams
112% more Spell Damage
{tags:attribute}+36 to Intelligence
{range:0.5}Debuffs you inflict have (20-30)% increased Slow Magnitude
Twice Corrupted
`);

  assert.equal(item.rarity, 'UNIQUE');
  assert.equal(item.name, 'Screamcatcher');
  assert.equal(item.baseType, 'Roaring Staff');
  assert.equal(item.itemLevel, 53);
  assert.equal(item.quality, 20);
  assert.equal(item.levelReq, 50);
  assert.deepEqual(item.sockets, ['S', 'S']);
  assert.deepEqual(item.runes, ["Hedgewitch Assandra's Rune of Wisdom", 'Perfect Iron Rune']);
  assert.equal(item.corrupted, true);
  assert.equal(item.twiceCorrupted, true);
  assert.equal(item.mirrored, false);
  assert.equal(item.crafted, false);
  assert.deepEqual(item.grantsSkills, ['Level 20 Unleash', 'Level 20 Eternal Screams']);
  assert.equal(item.implicits.length, 7);
  assert.equal(item.implicits[4]!.text, '21% increased chance to Shock');
  assert.deepEqual(item.implicits[4]!.flags, ['enchant']);
  assert.equal(item.implicits[5]!.text, 'Grants Skill: Level 20 Unleash');
  assert.deepEqual(item.implicits[0]!.flags, ['enchant', 'rune']);
  assert.deepEqual(
    item.explicits.map((mod) => mod.text),
    [
      '112% more Spell Damage',
      '+36 to Intelligence',
      'Debuffs you inflict have 25% increased Slow Magnitude',
    ],
  );
  assert.deepEqual(
    item.explicits.map((mod) => mod.flags),
    [[], [], []],
  );
  assert.deepEqual(
    item.explicits.map((mod) => mod.kind),
    [null, null, null],
  );
});

test('parseItemText: magic item resolves base type, properties and flags', () => {
  const item = parseItemText(`
Rarity: MAGIC
Emperor's Lumbering Talisman of the Virtuoso
Unique ID: xyz
Crafted: true
Item Level: 80
Quality: 0
Sockets: S
Rune: Greater Resolve Rune
LevelReq: 52
Implicits: 3
{enchant}{rune}Bonded: Adds 6 to 10 Physical Damage to Attacks
{enchant}{rune}Bonded: Adds 5 to 8 Cold damage to Attacks
{enchant}{rune}+12 to Intelligence
{tags:physical_damage,damage,physical,attack}{prefix}{range:0.555556}(65-74)% increased Physical Damage
{tags:physical_damage,damage,physical,attack}{prefix}{range:0.666667}+(150-174) to Accuracy Rating
{tags:attribute}{suffix}{range:0}+(31-33) to Intelligence
`);

  assert.equal(item.rarity, 'MAGIC');
  assert.equal(item.name, "Emperor's Lumbering Talisman of the Virtuoso");
  assert.equal(item.baseType, 'Lumbering Talisman');
  assert.equal(item.crafted, true);
  assert.deepEqual(
    item.explicits.map((mod) => mod.text),
    ['70% increased Physical Damage', '+166 to Accuracy Rating', '+31 to Intelligence'],
  );
  assert.deepEqual(
    item.explicits.map((mod) => mod.kind),
    ['prefix', 'prefix', 'suffix'],
  );
  assert.deepEqual(
    item.explicits.map((mod) => mod.flags),
    [[], [], []],
  );
});

test('parseItemText: rare armour keeps properties, joins continuation lines, drops red-herring lines', () => {
  const item = parseItemText(`
Rarity: RARE
Foe Veil
Vermeil Circlet
Energy Shield: 328
Unique ID: q
Crafted: true
Item Level: 66
Quality: 20
Sockets: S S
Rune: Soul Core of Opiloti
LevelReq: 45
Implicits: 2
{enchant}{rune}+13% to Chaos Resistance
{enchant}{rune}25% increased Pin Duration
{tags:defences,energy_shield}{prefix}{fractured}{range:0.375}(92-100)% increased Energy Shield
{tags:attack}20% chance to gain Onslaught for 3 seconds when you kill an
enemy affected by Abyssal Wasting
{tags:red_herring}Historic
Corrupted
`);

  assert.equal(item.rarity, 'RARE');
  assert.equal(item.name, 'Foe Veil');
  assert.equal(item.baseType, 'Vermeil Circlet');
  assert.deepEqual(item.properties, [{ name: 'Energy Shield', value: '328' }]);
  assert.deepEqual(
    item.implicits.map((mod) => mod.text),
    ['+13% to Chaos Resistance', '25% increased Pin Duration'],
  );
  assert.deepEqual(
    item.implicits.map((mod) => mod.flags),
    [
      ['enchant', 'rune'],
      ['enchant', 'rune'],
    ],
  );
  assert.deepEqual(
    item.explicits.map((mod) => mod.text),
    [
      '95% increased Energy Shield',
      '20% chance to gain Onslaught for 3 seconds when you kill an enemy affected by Abyssal Wasting',
    ],
  );
  assert.deepEqual(item.explicits[0]!.flags, ['fractured']);
  assert.equal(item.explicits[0]!.kind, 'prefix');
  assert.deepEqual(item.explicits[1]!.flags, []);
  assert.equal(item.corrupted, true);
  assert.equal(item.twiceCorrupted, false);
});

test('parseItemText: mod flags (desecrated, crafted, custom) and kind', () => {
  const item = parseItemText(`
Rarity: RARE
Test Ring
Gold Ring
Unique ID: z
Crafted: true
Item Level: 80
LevelReq: 60
Implicits: 1
{enchant}Allocates Shatter Palm
{tags:defences}{prefix}{desecrated}+(43-46) to Spirit
{tags:defences}{suffix}{crafted}{range:1}+(31-35)% to Lightning Resistance
{tags:attack}{prefix}{fractured}{custom}Cannot be Frozen
`);

  assert.deepEqual(item.implicits[0], {
    text: 'Allocates Shatter Palm',
    kind: null,
    flags: ['enchant'],
  });
  assert.deepEqual(item.explicits, [
    { text: '+45 to Spirit', kind: 'prefix', flags: ['desecrated'] },
    { text: '+35% to Lightning Resistance', kind: 'suffix', flags: ['crafted'] },
    { text: 'Cannot be Frozen', kind: 'prefix', flags: ['fractured', 'custom'] },
  ]);
});

test('parseBuild: fixture matches the expected DTO shape', async () => {
  const build = await parseBuild({ code: fixtureCode });

  assert.deepEqual(build.meta, {
    className: 'Witch',
    ascendancy: 'Blood Mage',
    level: 96,
    mainSkillGroup: 8,
    mainSkillName: 'Bonestorm',
    treeVersion: '1_0',
    // No resolver passed: icons stay null.
    iconUrl: null,
  });

  // Items: 14 filled slots out of 20 items in the XML.
  assert.equal(build.items.length, 14);
  assert.equal(build.weaponSet, 1);
  assert.equal(build.weaponSetCount, 2);
  assert.deepEqual(
    build.items.map((i) => i.slot),
    [
      'Weapon 1',
      'Weapon 1 Swap',
      'Helmet',
      'Body Armour',
      'Gloves',
      'Boots',
      'Amulet',
      'Ring 1',
      'Ring 2',
      'Belt',
      'Charm 1',
      'Charm 2',
      'Charm 3',
      'Flask 1',
    ],
  );
  const bySlot = new Map(build.items.map((i) => [i.slot, i]));
  const weapon = bySlot.get('Weapon 1')!;
  assert.equal(weapon.name, 'Screamcatcher');
  assert.equal(weapon.baseType, 'Roaring Staff');
  assert.equal(weapon.corrupted, true);
  assert.equal(weapon.twiceCorrupted, true);
  assert.equal(weapon.iconUrl, null);
  assert.equal(weapon.grantsSkills.length, 2);
  assert.equal(bySlot.get('Gloves')!.explicits[0]!.text, '159% increased Armour');
  assert.equal(bySlot.get('Helmet')!.explicits[0]!.text, '95% increased Energy Shield');
  assert.deepEqual(bySlot.get('Helmet')!.explicits[0]!.flags, ['fractured']);
  assert.deepEqual(bySlot.get('Belt')!.properties, [{ name: 'Charm Slots', value: '2' }]);
  assert.equal(bySlot.get('Ring 1')!.name, 'Grip of Kulemak');
  assert.equal(
    bySlot.get('Ring 1')!.explicits.at(-1)!.text,
    '20% chance to gain Onslaught for 3 seconds when you kill an enemy affected by Abyssal Wasting',
  );
  assert.equal(bySlot.get('Weapon 1 Swap')!.baseType, 'Lumbering Talisman');
  assert.equal(bySlot.get('Charm 1')!.baseType, 'Stone Charm');
  assert.equal(bySlot.get('Charm 2')!.baseType, 'Thawing Charm');
  assert.equal(bySlot.get('Charm 3')!.baseType, 'Silver Charm');
  assert.equal(bySlot.get('Flask 1')!.baseType, 'Ultimate Life Flask');
  assert.equal(bySlot.get('Flask 1')!.explicits[0]!.text, '73% increased Amount Recovered');

  // Jewels: 5 socketed jewels in allocated passive sockets, in socket order.
  assert.deepEqual(
    build.jewels.map((j) => j.slot),
    ['Jewel 1', 'Jewel 2', 'Jewel 3', 'Jewel 4', 'Jewel 5'],
  );
  assert.deepEqual(
    build.jewels.map((j) => [j.name, j.baseType, j.rarity]),
    [
      ['Undying Hate', 'Timeless Jewel', 'UNIQUE'],
      ['Foe Essence', 'Time-Lost Ruby', 'RARE'],
      ['Loath Essence', 'Ruby', 'RARE'],
      ["Pale Sovereign's Demand", 'Diamond', 'UNIQUE'],
      ['Loath Splinter', 'Ruby', 'RARE'],
    ],
  );
  assert.equal(build.jewels[0]!.corrupted, false);
  assert.ok(
    build.jewels[0]!.explicits.some((mod) => mod.text === 'Passives in radius are Conquered by the Abyssals'),
  );
  assert.equal(build.jewels[2]!.corrupted, true);
  assert.equal(build.jewels[2]!.crafted, true);
  assert.ok(build.jewels[2]!.implicits.length > 0);
  assert.ok(build.jewels.every((j) => j.iconUrl === null));

  // Raw XML contains 20 <Item> elements (jewels and an unused flask are not in the item set).
  const root = parsePobXml(fixtureXml);
  assert.equal(root.Items?.Item?.length, 20);

  // Skills: 11 groups / 58 gems (46 supports, 12 actives).
  assert.equal(build.skillGroups.length, 11);
  const gems = build.skillGroups.flatMap((g) => g.gems);
  assert.equal(gems.length, 58);
  assert.equal(gems.filter((g) => g.isSupport).length, 46);
  assert.equal(gems.filter((g) => !g.isSupport).length, 12);
  const main = build.skillGroups.find((g) => g.isMain)!;
  assert.equal(main.index, 8);
  assert.equal(main.label, 'Bonestorm');
  assert.equal(main.gems[0]!.name, 'Bonestorm');
  assert.equal(main.gems[0]!.level, 20);
  assert.equal(build.skillGroups.filter((g) => g.isMain).length, 1);
  assert.equal(build.skillGroups[0]!.label, 'Life Remnants');
  assert.equal(build.skillGroups[2]!.source, 'Item:16:Screamcatcher, Roaring Staff');
  assert.equal(build.skillGroups[2]!.slot, 'Weapon 1');
  assert.equal(build.skillGroups[10]!.source, 'Tree:26282');
  assert.equal(build.skillGroups[1]!.source, null);
  assert.equal(build.skillGroups[1]!.slot, null);
  // Weapon set flags: Unleash is bound to Weapon 1, Life Remnants is active in both sets.
  assert.deepEqual(build.skillGroups[2]!.weaponSets, [1]);
  assert.deepEqual(build.skillGroups[0]!.weaponSets, [1, 2]);

  // Passives: 147 allocated nodes; 3 keystones / 5 ascendancy notables / 25 notables / 5 sockets.
  const p = build.passives;
  assert.equal(p.allocatedNodeIds.length, 147);
  assert.equal(p.classStartNodeId, 54447);
  assert.equal(p.ascendStartNodeId, 59822);
  assert.equal(p.summary.keystones.length, 3);
  assert.deepEqual(
    p.summary.keystones.map((n) => n.name),
    ["Zealot's Oath", 'Whispers of Doom', 'Wildsurge Incantation'],
  );
  assert.equal(p.summary.ascendancyNotables.length, 5);
  assert.ok(p.summary.ascendancyNotables.every((n) => n.ascendancyName === 'Blood Mage'));
  assert.equal(p.summary.notables.length, 25);
  assert.equal(p.summary.jewelSockets.length, 5);
  assert.deepEqual(
    p.jewelSockets.map((s) => s.nodeId),
    [344, 21984, 29123, 36130, 38615],
  );
  assert.deepEqual(
    p.attributeOverride.strNodes.length +
      p.attributeOverride.dexNodes.length +
      p.attributeOverride.intNodes.length,
    32,
  );
  assert.equal(p.variantOverrides.length, 7);
  assert.deepEqual(p.weaponSetNodes, []);
  const fireTattoo = p.variantOverrides.find((v) => v.nodeId === 7855)!;
  assert.equal(fireTattoo.name, 'Fire Tattoo of Ngamahu');
  assert.deepEqual(fireTattoo.stats, ['+5% to Fire Resistance']);

  // Stats: curated list of 41 keys in display order.
  assert.equal(build.stats.length, 41);
  assert.deepEqual(build.stats[0], { key: 'CombinedDPS', value: 94588.161366667 });
  assert.deepEqual(build.stats.at(-1), { key: 'EnduranceChargesMax', value: 3 });
  assert.equal(build.stats.find((s) => s.key === 'Life')!.value, 3112);
});

test('parseBuild: copies optional characterName into meta', async () => {
  const build = await parseBuild({
    code: fixtureCode,
    characterName: ' DemoBloodMage ',
  });
  assert.equal(build.meta.characterName, 'DemoBloodMage');
});

test('parseBuild: rejects unsupported tree versions', async () => {
  const oldTreeXml = fixtureXml.replace('treeVersion="1_0"', 'treeVersion="0_5"');
  assert.notEqual(oldTreeXml, fixtureXml);
  await assert.rejects(
    () => parseBuild({ code: encodePobCode(oldTreeXml) }),
    (err: unknown) => err instanceof PobError && err.code === ERROR_CODES.UNSUPPORTED_TREE_VERSION,
  );
});

test('parseBuild: fills icons via the provided resolver', async () => {
  const requested: string[] = [];
  const fakeFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    requested.push(url);
    if (url.includes('Bonestorm')) {
      return new Response(
        '<img loading="lazy" class="gemSkill" src="https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonestorm.webp"/>',
        { status: 200 },
      );
    }
    return new Response('<html><head></head><body>no icon</body></html>', { status: 200 });
  }) as typeof fetch;

  const cachePath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'poe2-icons-')), 'cache.json');
  const { Poe2DbIconResolver } = await import('../src/icons/poe2db-icon-resolver.js');
  const icons = new Poe2DbIconResolver({ cachePath, fetchImpl: fakeFetch, concurrency: 8 });
  const build: BuildDto = await parseBuild({ code: fixtureCode }, { icons });
  await icons.flush();

  const mainGem = build.skillGroups.find((g) => g.isMain)!.gems[0]!;
  assert.equal(
    mainGem.iconUrl,
    'https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonestorm.webp',
  );
  assert.equal(
    build.meta.iconUrl,
    'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconIntFour_Witch2.webp',
  );
  const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as {
    version: number;
    entries: Record<string, string | null>;
  };
  assert.equal(
    saved.entries['character:witch|blood mage'],
    'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconIntFour_Witch2.webp',
  );
  assert.ok(build.items.every((i) => i.iconUrl === null));
  assert.ok(build.jewels.every((j) => j.iconUrl === null));
  // Cache was persisted: a second run must not issue any network requests.
  const before = requested.length;
  const icons2 = new Poe2DbIconResolver({ cachePath, fetchImpl: fakeFetch, concurrency: 8 });
  const again: BuildDto = await parseBuild({ code: fixtureCode }, { icons: icons2 });
  assert.equal(requested.length, before);
  assert.equal(again.skillGroups.find((g) => g.isMain)!.gems[0]!.iconUrl, mainGem.iconUrl);
  assert.equal(again.meta.iconUrl, build.meta.iconUrl);
  assert.ok(requested.length > 0);
});

test('parseBuild: fills icons via Poe2WikiIconResolver', async () => {
  const requested: string[] = [];
  const wikiFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    requested.push(url);
    const params = new URL(url).searchParams;
    const prop = params.get('prop');
    const titles = (params.get('titles') ?? '').split('|').filter(Boolean);
    if (prop === 'images') {
      const pages = titles.map((title) => ({
        ns: 0,
        title,
        images: [{ ns: 6, title: `File:${title} inventory icon.png` }],
      }));
      return Response.json({ batchcomplete: true, query: { pages } });
    }
    if (prop === 'imageinfo') {
      const pages = titles.map((title) => {
        const file = title.replace(/^File:/i, '');
        return {
          ns: 6,
          title,
          imageinfo: [{ url: `https://www.poe2wiki.net/images/x/xx/${encodeURIComponent(file)}` }],
        };
      });
      return Response.json({ batchcomplete: true, query: { pages } });
    }
    return Response.json({});
  }) as typeof fetch;

  const cachePath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'poe2-icons-')), 'cache.json');
  const { Poe2WikiIconResolver } = await import('../src/icons/poe2wiki-icon-resolver.js');
  const icons = new Poe2WikiIconResolver({ cachePath, fetchImpl: wikiFetch, requestIntervalMs: 0 });
  const build: BuildDto = await parseBuild({ code: fixtureCode }, { icons });
  await icons.flush();

  assert.equal(
    build.meta.iconUrl,
    'https://www.poe2wiki.net/images/d/da/Blood_Mage_portrait.png',
  );
  const mainGem = build.skillGroups.find((g) => g.isMain)!.gems[0]!;
  assert.equal(
    mainGem.iconUrl,
    `https://www.poe2wiki.net/images/x/xx/${encodeURIComponent(`${mainGem.name} inventory icon.png`)}`,
  );
  assert.ok(build.items.some((item) => item.iconUrl?.startsWith('https://www.poe2wiki.net/images/')));
  assert.ok(requested.every((url) => url.startsWith('https://www.poe2wiki.net/api.php?')));

  // Cache was persisted: a second run must not issue any network requests.
  const before = requested.length;
  const icons2 = new Poe2WikiIconResolver({ cachePath, fetchImpl: wikiFetch, requestIntervalMs: 0 });
  const again: BuildDto = await parseBuild({ code: fixtureCode }, { icons: icons2 });
  assert.equal(requested.length, before);
  assert.equal(again.meta.iconUrl, build.meta.iconUrl);
  assert.equal(again.skillGroups.find((g) => g.isMain)!.gems[0]!.iconUrl, mainGem.iconUrl);
});

test('collectIconRequests/applyIcons: runic-prefixed bases share the ordinary base icon key', async () => {
  const build = await parseBuild({ code: fixtureCode });
  const body = build.items.find((item) => item.slot === 'Body Armour')!;
  body.rarity = 'NORMAL';
  body.name = 'Runeforged Feathered Raiment';
  body.baseType = 'Runeforged Feathered Raiment';

  const gloves = build.items.find((item) => item.slot === 'Gloves')!;
  gloves.rarity = 'NORMAL';
  gloves.name = 'Runemastered Feathered Robe';
  gloves.baseType = 'Runemastered Feathered Robe';

  const helmet = build.items.find((item) => item.slot === 'Helmet')!;
  helmet.rarity = 'UNIQUE';
  helmet.name = 'Some Unique';
  helmet.baseType = 'Runeforged Kamasan Tiara';

  const boots = build.items.find((item) => item.slot === 'Boots')!;
  boots.rarity = 'NORMAL';
  boots.name = 'Simple Boots';
  boots.baseType = 'Simple Boots';

  const requests = collectIconRequests(build);
  const queriesFor = (key: string): string[] => {
    const request = requests.find((candidate) => candidate.key === key && candidate.kind === 'item');
    assert.ok(request, `missing request for ${key}`);
    return request.kind === 'item' ? request.queries : [];
  };

  assert.deepEqual(queriesFor('item:Feathered Raiment'), [
    'Feathered Raiment',
    'Runeforged Feathered Raiment',
  ]);
  assert.deepEqual(queriesFor('item:Feathered Robe'), [
    'Feathered Robe',
    'Runemastered Feathered Robe',
  ]);
  assert.deepEqual(queriesFor('item:Some Unique'), [
    'Some Unique',
    'Kamasan Tiara',
    'Runeforged Kamasan Tiara',
  ]);
  assert.deepEqual(queriesFor('item:Simple Boots'), ['Simple Boots']);

  const icons = new Map<string, string | null>([
    ['item:Feathered Raiment', 'https://www.poe2wiki.net/images/4/4d/Mystic_Raiment_inventory_icon.png'],
    ['item:Feathered Robe', 'https://www.poe2wiki.net/images/d/d3/Feathered_Robe_inventory_icon.png'],
    ['item:Some Unique', 'https://www.poe2wiki.net/images/7/7e/Feathered_Tiara_inventory_icon.png'],
    ['item:Simple Boots', 'https://www.poe2wiki.net/images/0/00/Simple_Boots_inventory_icon.png'],
  ]);
  applyIcons(build, icons);
  assert.equal(body.iconUrl, icons.get('item:Feathered Raiment'));
  assert.equal(body.baseType, 'Runeforged Feathered Raiment');
  assert.equal(gloves.iconUrl, icons.get('item:Feathered Robe'));
  assert.equal(helmet.iconUrl, icons.get('item:Some Unique'));
  assert.equal(boots.iconUrl, icons.get('item:Simple Boots'));
});

test('collectIconRequests/applyIcons: templated minion gems use the base gem icon', async () => {
  const build = await parseBuild({ code: fixtureCode });
  const gem = build.skillGroups[0]!.gems[0]!;
  gem.name = 'Companion: Zekoa, the Headcrusher';
  const spectre = build.skillGroups[0]!.gems[1]!;
  spectre.name = 'Spectre: Skeleton Sniper';
  const soulCrystal = build.skillGroups[0]!.gems[2]!;
  soulCrystal.name = 'Soul Crystal: The Unborn Lich';

  const requests = collectIconRequests(build);
  const gemKeys = requests.filter((request) => request.kind === 'gem').map((request) => request.key);
  assert.ok(gemKeys.includes('gem:Tame Beast'));
  assert.ok(gemKeys.includes('gem:Bind Spectre'));
  assert.ok(gemKeys.includes('gem:His Grave Command'));
  assert.ok(!gemKeys.some((key) => key.startsWith('gem:Companion:')));

  const icons = new Map<string, string | null>([
    ['gem:Tame Beast', 'https://example.test/tame-beast.webp'],
    ['gem:Bind Spectre', 'https://example.test/bind-spectre.webp'],
    ['gem:His Grave Command', 'https://example.test/his-grave-command.webp'],
  ]);
  applyIcons(build, icons);
  assert.equal(gem.iconUrl, 'https://example.test/tame-beast.webp');
  assert.equal(spectre.iconUrl, 'https://example.test/bind-spectre.webp');
  assert.equal(soulCrystal.iconUrl, 'https://example.test/his-grave-command.webp');
  // Displayed names are unchanged.
  assert.equal(gem.name, 'Companion: Zekoa, the Headcrusher');
  assert.equal(spectre.name, 'Spectre: Skeleton Sniper');
  assert.equal(soulCrystal.name, 'Soul Crystal: The Unborn Lich');
});

test('parseBuild: accepts any IconResolver strategy implementation', async () => {
  const { IconResolver } = await import('../src/icons/icon-resolver.js');
  class StubIconResolver extends IconResolver {
    readonly requested: string[] = [];
    override async resolveAll(requests: readonly { key: string }[]) {
      return new Map(requests.map((r) => {
        this.requested.push(r.key);
        return [r.key, `https://example.test/${encodeURIComponent(r.key)}`];
      }));
    }
  }
  const icons = new StubIconResolver();
  const build = await parseBuild({ code: fixtureCode }, { icons });
  assert.equal(
    build.meta.iconUrl,
    'https://example.test/character%3Awitch%7Cblood%20mage',
  );
  assert.ok(icons.requested.includes('character:witch|blood mage'));
  const mainGem = build.skillGroups.find((g) => g.isMain)!.gems[0]!;
  assert.equal(mainGem.iconUrl, `https://example.test/${encodeURIComponent(`gem:${mainGem.name}`)}`);
  // Default flush() from the abstract base class is a no-op.
  await icons.flush();
});

test('tree asset is loadable through tree-data', async () => {
  const { loadTreeData } = await import('../src/pob/tree-data.js');
  const tree: TreeDataDto | null = loadTreeData('1_0');
  assert.ok(tree);
  assert.equal(Object.keys(tree.nodes).length, 5459);
  assert.equal(loadTreeData('0_5'), null);
});

test('parseBuild: fixture with Sinister Jewel Sockets (Voices) includes all socketed jewels', async () => {
  const code = fs.readFileSync(path.join(import.meta.dirname, 'fixtures', 'duelist-pob-code.txt'), 'utf8').trim();
  const build = await parseBuild({ code });

  // The two Sinister sockets granted by Voices are absent from `Spec.nodes` but still hold jewels.
  assert.equal(build.passives.allocatedNodeIds.length, 164);
  assert.ok(!build.passives.allocatedNodeIds.includes(26178));
  assert.ok(!build.passives.allocatedNodeIds.includes(62152));
  assert.deepEqual(
    build.passives.jewelSockets.map((s) => s.nodeId),
    [2491, 19598, 20785, 24912, 26178, 40415, 58953, 62152, 63132],
  );
  // Summary keeps listing only sockets present in `Spec.nodes`.
  assert.deepEqual(
    build.passives.summary.jewelSockets.map((s) => s.id),
    [2491, 19598, 20785, 24912, 40415, 58953, 63132],
  );
  assert.deepEqual(
    build.jewels.map((j) => [j.slot, j.name, j.baseType]),
    [
      ['Jewel 1', 'From Nothing', 'Diamond'],
      ['Jewel 2', 'Against the Darkness', 'Time-Lost Diamond'],
      ['Jewel 3', 'Viper Curio', 'Time-Lost Ruby'],
      ['Jewel 4', 'Heart of the Well', 'Diamond'],
      ['Jewel 5', 'Bramble Eye', 'Ruby'],
      ['Jewel 6', 'Voices', 'Sapphire'],
      ['Jewel 7', 'Megalomaniac', 'Diamond'],
      ['Jewel 8', 'Carrion Cut', 'Ruby'],
      ["Jewel 9", "Pale Sovereign's Demand", 'Diamond'],
    ],
  );
});

test('resolveAllocatedJewelSockets: keeps sockets allocated in the tree and drops stale unallocated ones', async () => {
  const { loadTreeData } = await import('../src/pob/tree-data.js');
  const tree = loadTreeData('1_0')!;
  const sockets = [
    { nodeId: 344, itemId: 2 },
    { nodeId: 21984, itemId: 3 },
  ];
  const itemsXml = {
    Item: [
      { id: '2', '#text': jewelText('Socketed Jewel') },
      { id: '3', '#text': jewelText('Stale Jewel') },
    ],
  };
  assert.deepEqual(
    resolveAllocatedJewelSockets(tree, sockets, [344], itemsXml).map((s) => s.nodeId),
    [344],
  );
});

test('resolveAllocatedJewelSockets: Allocates Zarokh\'s Gift grants socket 11184', async () => {
  const { loadTreeData } = await import('../src/pob/tree-data.js');
  const tree = loadTreeData('1_0')!;
  const sockets = [
    { nodeId: 344, itemId: 2 },
    { nodeId: 11184, itemId: 3 },
  ];
  const itemsXml = {
    activeItemSet: '1',
    ItemSet: [
      {
        id: '1',
        weaponSet: '1',
        Slot: [
          { name: 'Amulet', itemId: '4' },
          { name: 'Weapon 1', itemId: '0' },
        ],
      },
    ],
    Item: [
      { id: '2', '#text': jewelText('Stale Jewel') },
      { id: '3', '#text': jewelText('Zarokh Jewel') },
      { id: '4', '#text': amuletText("Allocates Zarokh's Gift") },
    ],
  };
  assert.deepEqual(
    resolveAllocatedJewelSockets(tree, sockets, [], itemsXml).map((s) => s.nodeId),
    [11184],
  );
});

test('resolveAllocatedJewelSockets: Voices grants the first N Sinister sockets in PoB alias order', async () => {
  const { loadTreeData } = await import('../src/pob/tree-data.js');
  const tree = loadTreeData('1_0')!;
  const sockets = [
    { nodeId: 62152, itemId: 2 }, // voices_jewel_slot1
    { nodeId: 26178, itemId: 3 }, // voices_jewel_slot2
    { nodeId: 23960, itemId: 4 }, // voices_jewel_slot3__
    { nodeId: 39087, itemId: 5 }, // voices_jewel_slot4
    { nodeId: 3367, itemId: 6 }, // voices_jewel_slot5
  ];
  const itemsXml = {
    activeItemSet: '1',
    ItemSet: [
      {
        id: '1',
        weaponSet: '1',
        Slot: [{ name: 'Ring 1', itemId: '7' }],
      },
    ],
    Item: [
      { id: '2', '#text': jewelText('Jewel 1') },
      { id: '3', '#text': jewelText('Jewel 2') },
      { id: '4', '#text': jewelText('Jewel 3') },
      { id: '5', '#text': jewelText('Jewel 4') },
      { id: '6', '#text': jewelText('Jewel 5') },
      { id: '7', '#text': voicesText(2) },
    ],
  };
  assert.deepEqual(
    resolveAllocatedJewelSockets(tree, sockets, [], itemsXml).map((s) => s.nodeId),
    [62152, 26178],
  );
});

function jewelText(name: string): string {
  return `Rarity: RARE\n${name}\nRuby\nItem Level: 80\nImplicits: 0\n10% increased Fire Damage`;
}

function amuletText(implicit: string): string {
  return `Rarity: RARE\nTest Amulet\nAbsent Amulet\nItem Level: 80\nImplicits: 1\n${implicit}\n+30 to maximum Life`;
}

function voicesText(count: number): string {
  return `Rarity: UNIQUE\nVoices\nSapphire\nItem Level: 80\nImplicits: 0\nAllocates ${count} Sinister Jewel sockets`;
}

test('tree asset: edge orbit sign matches normalized [min, max] endpoint order', async () => {
  const { loadTreeData } = await import('../src/pob/tree-data.js');
  const tree = loadTreeData('1_0');
  assert.ok(tree);
  const orbitOf = (a: number, b: number) => {
    const edge = tree.edges.find(([x, y]) => x === a && y === b);
    assert.ok(edge, `missing edge ${a}:${b}`);
    return edge[2];
  };
  // Blood Mage ascendancy arcs: the sign of `orbit` must bend the arc the same way PoB does
  // (owner -> target in tree.json) after endpoints were normalized to [min id, max id].
  assert.equal(orbitOf(3165, 8415), 5); // Life <-> Sanguimancy
  assert.equal(orbitOf(8415, 59342), 5); // Sanguimancy <-> Life Leech
  assert.equal(orbitOf(23416, 59342), -5); // Vitality Siphon <-> Life Leech
  assert.equal(orbitOf(27667, 30071), 9); // Whispers of the Flesh <-> Curse Effect
  assert.equal(orbitOf(26383, 30117), -9); // Sunder the Flesh <-> Spell Critical Chance
  // Edges without an orbit stay 0, INT_MAX sentinel is preserved.
  assert.equal(orbitOf(8415, 59822), 0); // Sanguimancy <-> Blood Mage
  const sentinel = tree.edges.find(([, , orbit]) => Math.abs(orbit) === 2147483647);
  assert.ok(sentinel, 'expected at least one INT_MAX orbit edge');
});

test('parseBuild: Manifold Master grants a third weapon set (duelist fixture)', async () => {
  const code = fs
    .readFileSync(path.join(import.meta.dirname, 'fixtures', 'duelist-pob-code.txt'), 'utf8')
    .trim();
  const build = await parseBuild({ code });

  // The third set comes from the allocated "Gain an additional Weapon Set" node, not from slots.
  assert.equal(build.weaponSet, 1);
  assert.equal(build.weaponSetCount, 3);

  const bySlot = new Map(build.items.map((i) => [i.slot, i]));
  assert.deepEqual(
    ['Weapon 1', 'Weapon 1 Swap', 'Weapon 1 Set 3', 'Weapon 2', 'Weapon 2 Swap', 'Weapon 2 Set 3'].map(
      (slot) => [slot, bySlot.get(slot)?.name, bySlot.get(slot)?.baseType],
    ),
    [
      ['Weapon 1', "Oro's Sacrifice", 'Twilight Longsword'],
      ['Weapon 1 Swap', 'Glyph Brand', 'Lumen Mace'],
      ['Weapon 1 Set 3', 'Greentusk', 'Sanctuary Sword'],
      ['Weapon 2', 'Empyrean Ram', 'Chronal Sceptre'],
      ['Weapon 2 Swap', 'Sacred Flame', 'Shrine Sceptre'],
      ['Weapon 2 Set 3', 'Greentusk', 'Sanctuary Sword'],
    ],
  );

  // Passive nodes allocated only in a weapon set, parsed from `<WeaponSetN nodes="…">`.
  assert.deepEqual(
    build.passives.weaponSetNodes.map((g) => [g.weaponSet, g.nodeIds.length]),
    [
      [1, 10],
      [2, 1],
      [3, 10],
    ],
  );
  assert.ok(!build.passives.weaponSetNodes.some((g) => g.nodeIds.includes(50042)));
  // Every node in `weaponSetNodes` must be allocated; jewel sockets never belong to a set.
  const { loadTreeData } = await import('../src/pob/tree-data.js');
  const tree = loadTreeData('1_0')!;
  const allocated = new Set(build.passives.allocatedNodeIds);
  for (const group of build.passives.weaponSetNodes) {
    assert.ok(group.nodeIds.every((id) => allocated.has(id)));
    assert.ok(group.nodeIds.every((id) => !tree.nodes[String(id)]?.flags.includes('jewelSocket')));
  }

  // Skill groups carry their weapon set flags (`set1`/`set2`/`set3`).
  const groupByName = (label: string, slot: string | null) =>
    build.skillGroups.find((g) => g.label === label && g.slot === slot)!;
  assert.deepEqual(groupByName('Sword Slash', 'Weapon 1').weaponSets, [1]);
  assert.deepEqual(groupByName('Sand of the Dunes', null).weaponSets, [1, 2, 3]);
  assert.deepEqual(groupByName('Purity of Fire', 'Weapon 2 Swap').weaponSets, [2]);
  assert.deepEqual(groupByName('Mace Strike', 'Weapon 1 Swap').weaponSets, [2]);
  assert.deepEqual(groupByName('Sword Slash', 'Weapon 1 Set 3').weaponSets, [3]);
  assert.deepEqual(groupByName('Parry', 'Weapon 1 Set 3').weaponSets, [3]);
  assert.deepEqual(groupByName('Engage', null).weaponSets, [1, 3]);
});

test('weapon-sets: resolves the set count from extensible sources', async () => {
  const { additionalWeaponSetsFromMods, resolveWeaponSetCount, WEAPON_SET_BONUS_RULES } =
    await import('../src/pob/weapon-sets.js');
  const base = {
    activeWeaponSet: 1,
    allocatedNodeStats: [] as string[],
    equippedItemMods: [] as string[],
    weaponSetNodes: [] as { weaponSet: number; nodeIds: number[] }[],
    filledSlotNames: [] as string[],
  };

  assert.equal(resolveWeaponSetCount(base), 2);
  // Node stat grants an additional set.
  assert.equal(
    resolveWeaponSetCount({ ...base, allocatedNodeStats: ['Gain an additional Weapon Set'] }),
    3,
  );
  // Item mod grants an additional set.
  assert.equal(
    resolveWeaponSetCount({ ...base, equippedItemMods: ['Gain an additional Weapon Set'] }),
    3,
  );
  // Multiple sources stack; unknown lines are ignored.
  assert.equal(
    resolveWeaponSetCount({
      ...base,
      allocatedNodeStats: ['Gain an additional Weapon Set', 'Unrelated stat'],
      equippedItemMods: ['Gain an additional Weapon Set'],
    }),
    4,
  );
  // Fallbacks: active set 3, a filled Set 3 slot or a WeaponSet3 node group.
  assert.equal(resolveWeaponSetCount({ ...base, activeWeaponSet: 3 }), 3);
  assert.equal(resolveWeaponSetCount({ ...base, filledSlotNames: ['Weapon 1 Set 3'] }), 3);
  assert.equal(
    resolveWeaponSetCount({
      ...base,
      weaponSetNodes: [{ weaponSet: 3, nodeIds: [1] }],
    }),
    3,
  );
  // Empty weapon-set groups do not raise the count.
  assert.equal(
    resolveWeaponSetCount({ ...base, weaponSetNodes: [{ weaponSet: 3, nodeIds: [] }] }),
    2,
  );
  // Rules are an extensible table: adding a rule makes new wording work.
  assert.equal(additionalWeaponSetsFromMods(['Gain an additional Weapon Set']), 1);
  assert.ok(WEAPON_SET_BONUS_RULES.length >= 1);
});

test('slots: weaponSetSlotOf maps Set 3 slots and weaponSlotLabel formats them', async () => {
  const { isWeaponSetSlot, weaponSetSlotOf, weaponSlotLabel } = await import('@poe2-twitch/shared');
  assert.equal(weaponSetSlotOf('Weapon 1'), 1);
  assert.equal(weaponSetSlotOf('Weapon 2'), 1);
  assert.equal(weaponSetSlotOf('Weapon 1 Swap'), 2);
  assert.equal(weaponSetSlotOf('Weapon 2 Swap'), 2);
  assert.equal(weaponSetSlotOf('Weapon 1 Set 3'), 3);
  assert.equal(weaponSetSlotOf('Weapon 2 Set 3'), 3);
  assert.equal(weaponSetSlotOf('Weapon 1 Set 4'), 4);
  assert.equal(weaponSetSlotOf('Helmet'), null);
  assert.equal(weaponSetSlotOf('Weapon 1 Set 2'), null);
  assert.equal(isWeaponSetSlot('Weapon 1 Set 3'), true);
  assert.equal(isWeaponSetSlot('Helmet'), false);
  assert.equal(weaponSlotLabel('Weapon 1', 1), 'Weapon 1');
  assert.equal(weaponSlotLabel('Weapon 1', 2), 'Weapon 1 Swap');
  assert.equal(weaponSlotLabel('Weapon 2', 3), 'Weapon 2 Set 3');
});

test('parseWeaponSet: keeps set numbers above 2 and clamps invalid values', async () => {
  const { parseWeaponSet } = await import('../src/pob/items.js');
  assert.equal(parseWeaponSet(undefined), 1);
  assert.equal(parseWeaponSet({}), 1);
  assert.equal(
    parseWeaponSet({ activeItemSet: '1', ItemSet: [{ id: '1', weaponSet: '3' }] }),
    3,
  );
  assert.equal(
    parseWeaponSet({ activeItemSet: '1', ItemSet: [{ id: '1', weaponSet: '2' }] }),
    2,
  );
  assert.equal(
    parseWeaponSet({ activeItemSet: '1', ItemSet: [{ id: '1', weaponSet: '0' }] }),
    1,
  );
  assert.equal(parseWeaponSet({ weaponSet: '3' }), 3);
});

test('slots: isSlotActiveInWeaponSet follows the active set; non-weapon slots stay active', async () => {
  const { isKnownItemSlot, isSlotActiveInWeaponSet } = await import('@poe2-twitch/shared');
  assert.equal(isSlotActiveInWeaponSet('Weapon 1 Set 3', 3), true);
  assert.equal(isSlotActiveInWeaponSet('Weapon 1 Set 3', 1), false);
  assert.equal(isSlotActiveInWeaponSet('Weapon 2 Set 3', 2), false);
  assert.equal(isSlotActiveInWeaponSet('Weapon 1', 1), true);
  assert.equal(isSlotActiveInWeaponSet('Weapon 1 Swap', 2), true);
  assert.equal(isSlotActiveInWeaponSet('Helmet', 3), true);
  assert.equal(isKnownItemSlot('Helmet'), true);
  assert.equal(isKnownItemSlot('Weapon 1 Set 4'), true);
  assert.equal(isKnownItemSlot('Unknown slot'), false);
});

test('resolveAllocatedJewelSockets: jewel sockets are active in every weapon set', async () => {
  const { loadTreeData } = await import('../src/pob/tree-data.js');
  const tree = loadTreeData('1_0')!;
  const sockets = [{ nodeId: 344, itemId: 2 }];
  for (const weaponSet of ['1', '2', '3']) {
    const itemsXml = {
      activeItemSet: '1',
      ItemSet: [
        {
          id: '1',
          weaponSet,
          Slot: [{ name: 'Weapon 1', itemId: '0' }],
        },
      ],
      Item: [{ id: '2', '#text': jewelText('Socketed Jewel') }],
    };
    assert.deepEqual(
      resolveAllocatedJewelSockets(tree, sockets, [344], itemsXml).map((s) => s.nodeId),
      [344],
    );
  }
});
