import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  NullIconResolver,
  characterIconKey,
  gemIconKey,
  itemIconKey,
} from '../src/icons/icon-resolver.js';
import { createIconResolver } from '../src/icons/create-icon-resolver.js';
import {
  Poe2DbIconResolver,
  extractGemIcon,
  extractItemIcon,
  extractItemIconVariant,
  poe2dbPageUrl,
  poe2dbSlug,
  splitItemVariantName,
} from '../src/icons/poe2db-icon-resolver.js';
import {
  Poe2WikiIconResolver,
  extractInventoryIcon,
  extractSupportGemBase,
  poe2wikiFileUrl,
  selectGemIconFile,
  selectInventoryIconFile,
  selectItemIconFile,
  selectSupportBaseIconFile,
} from '../src/icons/poe2wiki-icon-resolver.js';

function tempCachePath(): string {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'poe2-icons-')), 'icon-cache.json');
}

test('poe2db slug and page URL', () => {
  assert.equal(poe2dbSlug("Atziri's Acuity"), 'Atziris_Acuity');
  assert.equal(poe2dbSlug("Dominus' Grasp"), 'Dominus_Grasp');
  assert.equal(poe2dbSlug('Thawing Charm'), 'Thawing_Charm');
  assert.equal(poe2dbPageUrl('Thawing Charm'), 'https://poe2db.tw/us/Thawing_Charm');
});

test('extractGemIcon: active gem, support/lineage, og:image fallback', () => {
  const active =
    '<div><img loading="lazy" class="gemSkill" src="https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonestorm.webp"/></div>';
  assert.equal(
    extractGemIcon(active),
    'https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonestorm.webp',
  );

  const lineage =
    '<img loading="lazy" class="" src="https://cdn.poe2db.tw/image/Art/2DItems/Gems/New/NewSupport/Lineage/LineageMercy.webp"/><img loading="lazy" class="supportIcon" src="https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/blankgreensupport.webp"/>';
  assert.equal(
    extractGemIcon(lineage),
    'https://cdn.poe2db.tw/image/art/2dart/skillicons/support/4k/blankgreensupport.webp',
  );

  const ogOnly =
    '<meta property="og:image" content="https://cdn.poe2db.tw/image/Art/2DItems/Gems/New/WitchBoneStormSkillGem.webp" />';
  assert.equal(
    extractGemIcon(ogOnly),
    'https://cdn.poe2db.tw/image/Art/2DItems/Gems/New/WitchBoneStormSkillGem.webp',
  );
  assert.equal(extractGemIcon('<html><body>nothing</body></html>'), null);
});

test('extractGemIcon/extractItemIcon: relative og:image resolves against the CDN', () => {
  // poe2db pages like `Biting Frost` expose a relative `.png` og:image while the page body
  // references the real `.webp` icon on the CDN.
  const relativeWithWebp =
    '<meta property="og:image" content="Art/2DArt/SkillIcons/passives/colddamage.png" />' +
    '<img loading="lazy" src="https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/passives/colddamage.webp">';
  assert.equal(
    extractGemIcon(relativeWithWebp),
    'https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/passives/colddamage.webp',
  );

  const relativeOnly =
    '<meta property="og:image" content="Art/2DItems/Rings/Basetypes/GoldRing.webp" />';
  assert.equal(
    extractGemIcon(relativeOnly),
    'https://cdn.poe2db.tw/image/Art/2DItems/Rings/Basetypes/GoldRing.webp',
  );
  assert.equal(
    extractItemIcon(relativeOnly),
    'https://cdn.poe2db.tw/image/Art/2DItems/Rings/Basetypes/GoldRing.webp',
  );

  // Same image on the page with different casing is matched case-insensitively.
  const differentCase =
    '<meta property="og:image" content="art/2dart/skillicons/passives/colddamage.png" />' +
    '<img src="https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/passives/ColdDamage.webp">';
  assert.equal(
    extractGemIcon(differentCase),
    'https://cdn.poe2db.tw/image/Art/2DArt/SkillIcons/passives/ColdDamage.webp',
  );
});

test('extractItemIcon: prefers og:image 2DItems, then first CDN 2DItems image', () => {
  const og =
    '<meta property="og:image" content="https://cdn.poe2db.tw/image/Art/2DItems/Amours/Gloves/Uniques/AtzirisAcuity.webp" />';
  assert.equal(
    extractItemIcon(og),
    'https://cdn.poe2db.tw/image/Art/2DItems/Amours/Gloves/Uniques/AtzirisAcuity.webp',
  );

  const cdnOnly =
    '<meta property="og:image" content="https://cdn.poe2db.tw/image/Art/2DItems/Gems/New/WitchBoneStormSkillGem.webp" /><img src="https://cdn.poe2db.tw/image/Art/2DItems/Rings/Basetypes/SapphireRing.webp"/>';
  assert.equal(
    extractItemIcon(cdnOnly),
    'https://cdn.poe2db.tw/image/Art/2DItems/Gems/New/WitchBoneStormSkillGem.webp',
  );

  const no2d =
    '<meta property="og:image" content="https://cdn.poe2db.tw/image/other.webp" /><img src="https://cdn.poe2db.tw/image/Art/2DItems/Rings/Basetypes/SapphireRing.webp"/>';
  assert.equal(
    extractItemIcon(no2d),
    'https://cdn.poe2db.tw/image/Art/2DItems/Rings/Basetypes/SapphireRing.webp',
  );

  assert.equal(extractItemIcon('<html><body>nothing</body></html>'), null);
});

test('extractItemIconVariant: picks the icon from the tab whose properties match the variant', () => {
  const html = [
    '<div class="tab-content">',
    '<div id="EnergyBladeStormBladeOneHand" class="tab-pane fade show active">',
    '<div class="property">One Hand Swords</div>',
    '<img loading="lazy" src="https://cdn.poe2db.tw/image/Art/2DItems/Weapons/OneHandWeapons/OneHandSwords/OneHandSwordStormBlade.webp"/>',
    '</div>',
    '<div id="EnergyBladeStormBladeTwoHand" class="tab-pane fade">',
    '<div class="property">Two Hand Swords</div>',
    '<img loading="lazy" src="https://cdn.poe2db.tw/image/Art/2DItems/Weapons/TwoHandWeapons/TwoHandSwords/TwoHandSwordStormBlade.webp"/>',
    '</div>',
    '<div id="storm_bladebuff" class="tab-pane fade"><div class="property">Buff</div></div>',
    '</div>',
  ].join('');
  assert.equal(
    extractItemIconVariant(html, 'One Hand'),
    'https://cdn.poe2db.tw/image/Art/2DItems/Weapons/OneHandWeapons/OneHandSwords/OneHandSwordStormBlade.webp',
  );
  assert.equal(
    extractItemIconVariant(html, 'Two Hand'),
    'https://cdn.poe2db.tw/image/Art/2DItems/Weapons/TwoHandWeapons/TwoHandSwords/TwoHandSwordStormBlade.webp',
  );
  assert.equal(extractItemIconVariant(html, 'One Hand Axe'), null);
  assert.equal(extractItemIconVariant('<html></html>', 'One Hand'), null);
});

test('splitItemVariantName: splits hidden One/Two Handed PoB bases into page and tab property', () => {
  assert.deepEqual(splitItemVariantName('Energy Blade One Handed'), {
    page: 'Energy Blade',
    property: 'One Hand',
  });
  assert.deepEqual(splitItemVariantName('Energy Blade Two Handed'), {
    page: 'Energy Blade',
    property: 'Two Hand',
  });
  assert.equal(splitItemVariantName('Gold Ring'), null);
  assert.equal(splitItemVariantName('Some One Handed Thing'), null);
});

test('Poe2DbIconResolver: resolves, caches on disk, negative-caches, respects concurrency and retries', async () => {
  const cachePath = tempCachePath();
  const calls: string[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  let attempts = 0;

  const fakeFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((resolve) => setTimeout(resolve, 10));
    inFlight--;

    if (url.endsWith('/Bonestorm')) {
      return new Response(
        '<img loading="lazy" class="gemSkill" src="https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonestorm.webp"/>',
        { status: 200 },
      );
    }
    if (url.endsWith('/Mageblood')) {
      attempts++;
      if (attempts < 2) return new Response('rate limited', { status: 429 });
      return new Response(
        '<meta property="og:image" content="https://cdn.poe2db.tw/image/Art/2DItems/Belts/Uniques/Mageblood.webp" />',
        { status: 200 },
      );
    }
    if (url.endsWith('/Missing_Thing')) {
      return new Response('not found', { status: 404 });
    }
    return new Response('<html><body>no icon</body></html>', { status: 200 });
  }) as typeof fetch;

  const resolver = new Poe2DbIconResolver({
    cachePath,
    fetchImpl: fakeFetch,
    concurrency: 2,
    maxRetries: 3,
  });

  const requests = [
    { key: gemIconKey('Bonestorm'), kind: 'gem' as const, queries: ['Bonestorm'] },
    { key: itemIconKey('Mageblood'), kind: 'item' as const, queries: ['Mageblood', 'Utility Belt'] },
    { key: itemIconKey('Missing Thing'), kind: 'item' as const, queries: ['Missing Thing'] },
    { key: itemIconKey('Unresolvable'), kind: 'item' as const, queries: ['Unresolvable'] },
    // Duplicate keys in a batch are resolved once.
    { key: gemIconKey('Bonestorm'), kind: 'gem' as const, queries: ['Bonestorm'] },
  ];

  const icons = await resolver.resolveAll(requests);
  await resolver.flush();

  assert.equal(
    icons.get('gem:Bonestorm'),
    'https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonestorm.webp',
  );
  assert.equal(
    icons.get('item:Mageblood'),
    'https://cdn.poe2db.tw/image/Art/2DItems/Belts/Uniques/Mageblood.webp',
  );
  assert.equal(icons.get('item:Missing Thing'), null);
  assert.equal(icons.get('item:Unresolvable'), null);
  assert.ok(maxInFlight <= 2, `max concurrency exceeded: ${maxInFlight}`);
  assert.equal(calls.filter((c) => c.endsWith('/Bonestorm')).length, 1);
  assert.equal(calls.filter((c) => c.endsWith('/Mageblood')).length, 2);

  // Disk cache: gem/item hit + negative entries for both misses.
  const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as {
    version: number;
    entries: Record<string, string | null>;
  };
  assert.equal(saved.version, 1);
  assert.equal(
    saved.entries['gem:Bonestorm'],
    'https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonestorm.webp',
  );
  assert.equal(
    saved.entries['item:Mageblood'],
    'https://cdn.poe2db.tw/image/Art/2DItems/Belts/Uniques/Mageblood.webp',
  );
  assert.equal(saved.entries['item:Missing Thing'], null);
  assert.equal(saved.entries['item:Unresolvable'], null);

  // Fresh resolver with the same cache file: zero network calls.
  const callsBefore = calls.length;
  const resolver2 = new Poe2DbIconResolver({ cachePath, fetchImpl: fakeFetch });
  const icons2 = await resolver2.resolveAll(requests);
  assert.equal(calls.length, callsBefore);
  assert.deepEqual(Object.fromEntries(icons2), Object.fromEntries(icons));
});

test('Poe2DbIconResolver: unique item falls back from name to base type', async () => {
  const cachePath = tempCachePath();
  const fakeFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.endsWith('/Some_Unique')) return new Response('<html>no image</html>', { status: 200 });
    if (url.endsWith('/Utility_Belt')) {
      return new Response(
        '<meta property="og:image" content="https://cdn.poe2db.tw/image/Art/2DItems/Belts/Basetypes/UtilityBelt.webp" />',
        { status: 200 },
      );
    }
    return new Response('', { status: 404 });
  }) as typeof fetch;

  const resolver = new Poe2DbIconResolver({ cachePath, fetchImpl: fakeFetch });
  const icons = await resolver.resolveAll([
    { key: itemIconKey('Some Unique'), kind: 'item', queries: ['Some Unique', 'Utility Belt'] },
  ]);
  assert.equal(
    icons.get('item:Some Unique'),
    'https://cdn.poe2db.tw/image/Art/2DItems/Belts/Basetypes/UtilityBelt.webp',
  );
});

test('Poe2DbIconResolver: runic-prefixed base falls back to the prefixed page when the plain page is missing', async () => {
  const cachePath = tempCachePath();
  const calls: string[] = [];
  const iconUrl = 'https://cdn.poe2db.tw/image/Art/2DItems/Offhand/Foci/Basetypes/Focus11.webp';
  const fakeFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith('/Runeforged_Elegant_Focus')) {
      return new Response(`<meta property="og:image" content="${iconUrl}" />`, { status: 200 });
    }
    return new Response('not found', { status: 404 });
  }) as typeof fetch;

  const resolver = new Poe2DbIconResolver({ cachePath, fetchImpl: fakeFetch });
  const icons = await resolver.resolveAll([
    {
      key: itemIconKey('Elegant Focus'),
      kind: 'item',
      queries: ['Elegant Focus', 'Runeforged Elegant Focus'],
    },
  ]);
  await resolver.flush();

  assert.equal(icons.get('item:Elegant Focus'), iconUrl);
  assert.deepEqual(
    calls.map((url) => new URL(url).pathname),
    ['/us/Elegant_Focus', '/us/Runeforged_Elegant_Focus'],
  );
  const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as {
    version: number;
    entries: Record<string, string | null>;
  };
  assert.equal(saved.version, 1);
  assert.equal(saved.entries['item:Elegant Focus'], iconUrl);
});

test('Poe2DbIconResolver: hidden One/Two Handed bases fall back to the tabbed parent page', async () => {
  const cachePath = tempCachePath();
  const calls: string[] = [];
  const html = [
    '<div class="tab-content">',
    '<div id="EnergyBladeStormBladeOneHand" class="tab-pane fade show active">',
    '<div class="property">One Hand Swords</div>',
    '<img src="https://cdn.poe2db.tw/image/Art/2DItems/Weapons/OneHandWeapons/OneHandSwords/OneHandSwordStormBlade.webp"/>',
    '</div>',
    '<div id="EnergyBladeStormBladeTwoHand" class="tab-pane fade">',
    '<div class="property">Two Hand Swords</div>',
    '<img src="https://cdn.poe2db.tw/image/Art/2DItems/Weapons/TwoHandWeapons/TwoHandSwords/TwoHandSwordStormBlade.webp"/>',
    '</div>',
    '</div>',
  ].join('');
  const fakeFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith('/Energy_Blade')) return new Response(html, { status: 200 });
    return new Response('not found', { status: 404 });
  }) as typeof fetch;

  const resolver = new Poe2DbIconResolver({ cachePath, fetchImpl: fakeFetch });
  const icons = await resolver.resolveAll([
    {
      key: itemIconKey('Energy Blade One Handed'),
      kind: 'item',
      queries: ['Energy Blade One Handed'],
    },
    {
      key: itemIconKey('Energy Blade Two Handed'),
      kind: 'item',
      queries: ['Energy Blade Two Handed'],
    },
  ]);
  await resolver.flush();

  assert.equal(
    icons.get('item:Energy Blade One Handed'),
    'https://cdn.poe2db.tw/image/Art/2DItems/Weapons/OneHandWeapons/OneHandSwords/OneHandSwordStormBlade.webp',
  );
  assert.equal(
    icons.get('item:Energy Blade Two Handed'),
    'https://cdn.poe2db.tw/image/Art/2DItems/Weapons/TwoHandWeapons/TwoHandSwords/TwoHandSwordStormBlade.webp',
  );
  assert.deepEqual(
    calls.map((url) => new URL(url).pathname).sort(),
    [
      '/us/Energy_Blade',
      '/us/Energy_Blade',
      '/us/Energy_Blade_One_Handed',
      '/us/Energy_Blade_Two_Handed',
    ],
  );
  const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as {
    version: number;
    entries: Record<string, string | null>;
  };
  assert.equal(saved.entries['item:Energy Blade Two Handed'], icons.get('item:Energy Blade Two Handed'));
});

test('Poe2DbIconResolver: disabled mode never calls fetch', async () => {
  let called = false;
  const fakeFetch = (async () => {
    called = true;
    return new Response('', { status: 200 });
  }) as typeof fetch;
  const resolver = new Poe2DbIconResolver({ cachePath: tempCachePath(), fetchImpl: fakeFetch, enabled: false });
  const icons = await resolver.resolveAll([{ key: 'gem:X', kind: 'gem', queries: ['X'] }]);
  assert.equal(icons.get('gem:X'), null);
  assert.equal(called, false);
});

test('NullIconResolver: resolves every request to null', async () => {
  const resolver = new NullIconResolver();
  const icons = await resolver.resolveAll([
    { key: gemIconKey('Bonestorm'), kind: 'gem', queries: ['Bonestorm'] },
    { key: itemIconKey('Mageblood'), kind: 'item', queries: ['Mageblood'] },
    {
      key: characterIconKey('Witch', 'Blood Mage'),
      kind: 'character',
      className: 'Witch',
      ascendancy: 'Blood Mage',
    },
  ]);
  assert.deepEqual(Object.fromEntries(icons), {
    'gem:Bonestorm': null,
    'item:Mageblood': null,
    'character:witch|blood mage': null,
  });
  await resolver.flush();
});

test('createIconResolver: selects strategy by ICON_RESOLVER value', () => {
  assert.ok(createIconResolver('poe2wiki') instanceof Poe2WikiIconResolver);
  assert.ok(createIconResolver('poe2db') instanceof Poe2DbIconResolver);
  assert.ok(createIconResolver('none') instanceof NullIconResolver);
});

test('Poe2DbIconResolver: character portraits resolve statically, cache on disk and work when disabled', async () => {
  const cachePath = tempCachePath();
  let called = false;
  const fakeFetch = (async () => {
    called = true;
    return new Response('', { status: 200 });
  }) as typeof fetch;

  const requests = [
    {
      key: characterIconKey('Witch', 'Blood Mage'),
      kind: 'character' as const,
      className: 'Witch',
      ascendancy: 'Blood Mage',
    },
    {
      key: characterIconKey('  ranger ', 'Unknown Ascendancy'),
      kind: 'character' as const,
      className: '  ranger ',
      ascendancy: 'Unknown Ascendancy',
    },
    {
      key: characterIconKey('Unknown', ''),
      kind: 'character' as const,
      className: 'Unknown',
      ascendancy: '',
    },
    {
      // Unknown/empty ascendancy falls back to the base class portrait.
      key: characterIconKey('Witch', ''),
      kind: 'character' as const,
      className: 'Witch',
      ascendancy: '',
    },
  ];

  const resolver = new Poe2DbIconResolver({ cachePath, fetchImpl: fakeFetch });
  const icons = await resolver.resolveAll(requests);
  await resolver.flush();

  assert.equal(
    icons.get('character:witch|blood mage'),
    'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconIntFour_Witch2.webp',
  );
  assert.equal(
    icons.get('character:ranger|unknown ascendancy'),
    'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconDexFour.webp',
  );
  assert.equal(icons.get('character:unknown|'), null);
  assert.equal(
    icons.get('character:witch|'),
    'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconIntFour.webp',
  );
  assert.equal(called, false);

  // Character entries (including negative ones) are persisted to the shared cache.
  const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as {
    version: number;
    entries: Record<string, string | null>;
  };
  assert.equal(
    saved.entries['character:witch|blood mage'],
    'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconIntFour_Witch2.webp',
  );
  assert.equal(saved.entries['character:unknown|'], null);

  // Disabled mode still resolves character portraits from the static maps without network.
  const disabled = new Poe2DbIconResolver({ cachePath: tempCachePath(), fetchImpl: fakeFetch, enabled: false });
  const disabledIcons = await disabled.resolveAll([
    {
      key: characterIconKey('Monk', 'Acolyte of Chayula'),
      kind: 'character',
      className: 'Monk',
      ascendancy: 'Acolyte of Chayula',
    },
    { key: gemIconKey('X'), kind: 'gem', queries: ['X'] },
  ]);
  assert.equal(
    disabledIcons.get('character:monk|acolyte of chayula'),
    'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconDexIntFourb_Monk3.webp',
  );
  assert.equal(disabledIcons.get('gem:X'), null);
  assert.equal(called, false);
});

test('poe2wiki file URL uses the MediaWiki md5 path layout', () => {
  assert.equal(
    poe2wikiFileUrl('Mageblood inventory icon.png'),
    'https://www.poe2wiki.net/images/c/c0/Mageblood_inventory_icon.png',
  );
  assert.equal(
    poe2wikiFileUrl('Blood Mage portrait.png'),
    'https://www.poe2wiki.net/images/d/da/Blood_Mage_portrait.png',
  );
  assert.equal(
    poe2wikiFileUrl('Master-at-Arms portrait.png'),
    'https://www.poe2wiki.net/images/d/dd/Master-at-Arms_portrait.png',
  );
  // Special characters are percent-encoded in the path.
  assert.equal(
    poe2wikiFileUrl("Atziri's Acuity inventory icon.png"),
    'https://www.poe2wiki.net/images/b/bc/Atziri%27s_Acuity_inventory_icon.png',
  );
  assert.equal(
    poe2wikiFileUrl('Maim (support gem) inventory icon.png'),
    'https://www.poe2wiki.net/images/2/2a/Maim_%28support_gem%29_inventory_icon.png',
  );
});

test('poe2wiki icon selectors: items, gems, disambiguations, variants and tiers', () => {
  assert.equal(
    selectItemIconFile('Mageblood', [
      'Utility Belt inventory icon.png',
      'Mageblood inventory icon.png',
    ]),
    'Mageblood inventory icon.png',
  );
  assert.equal(selectItemIconFile('Mageblood', ['Utility Belt inventory icon.png']), null);
  assert.equal(selectItemIconFile('mageblood', ['Mageblood inventory icon.png']), 'Mageblood inventory icon.png');

  assert.equal(
    selectGemIconFile('Bonestorm', [
      'Bonestorm inventory icon.png',
      'Bonestorm skill icon.png',
      'Brutality I inventory icon.png',
    ]),
    'Bonestorm skill icon.png',
  );
  assert.equal(
    selectGemIconFile('Brutality I', ['Brutality I inventory icon.png']),
    'Brutality I inventory icon.png',
  );
  assert.equal(
    selectGemIconFile('Impale', [
      'Bonestorm skill icon.png',
      'Impale (support gem) inventory icon.png',
    ]),
    'Impale (support gem) inventory icon.png',
  );
  assert.equal(
    selectGemIconFile('Sword Slash', [
      'Sword Slash 1H skill icon.png',
      'Sword Slash 2H skill icon.png',
      'Sword Slash Dual skill icon.png',
    ]),
    'Sword Slash 1H skill icon.png',
  );
  assert.equal(
    selectGemIconFile('Prolonged Duration II', ['Prolonged Duration I inventory icon.png']),
    'Prolonged Duration I inventory icon.png',
  );
  assert.equal(selectGemIconFile('Prolonged Duration II', ['Unrelated inventory icon.png']), null);
  assert.equal(
    selectGemIconFile('Unknown Gem', ['Unknown Gem inventory icon.png']),
    'Unknown Gem inventory icon.png',
  );
});

test('poe2wiki support gem metadata fallback', () => {
  assert.equal(
    extractSupportGemBase('Metadata/Items/Gems/SupportGemBrutalityThree'),
    'Brutality',
  );
  assert.equal(
    extractSupportGemBase('Metadata/Items/Gems/SupportGemOverpowerThree'),
    'Overpower',
  );
  assert.equal(extractSupportGemBase('Metadata/Items/Gems/SupportGemMaim'), 'Maim');
  assert.equal(extractSupportGemBase('Metadata/Items/Gem/SkillGemBonestorm'), null);
  assert.equal(
    selectSupportBaseIconFile('Brutality', [
      'Brutality I inventory icon.png',
      'Brutality II inventory icon.png',
    ]),
    'Brutality I inventory icon.png',
  );
  assert.equal(selectSupportBaseIconFile('Brutality', ['Unrelated inventory icon.png']), null);
});

test('poe2wiki inventory_icon infobox fallback', () => {
  assert.equal(
    extractInventoryIcon(
      '{{Item\n|rarity_id = normal\n|name = Tawhoan Tower Shield\n|inventory_icon = Ancestor Tower Shield\n}}',
    ),
    'Ancestor Tower Shield',
  );
  // Optional `File:` prefix, `.png` suffix and HTML comments are stripped.
  assert.equal(
    extractInventoryIcon('{{Item\n|inventory_icon = <!-- old -->File:Foo inventory icon.png\n}}'),
    'Foo',
  );
  assert.equal(extractInventoryIcon('{{Item\n|name = Bonestorm\n}}'), null);
  assert.equal(extractInventoryIcon(''), null);
  assert.equal(
    selectInventoryIconFile('Ancestor Tower Shield', [
      'Aureate Targe inventory icon.png',
      'Ancestor Tower Shield inventory icon.png',
    ]),
    'Ancestor Tower Shield inventory icon.png',
  );
  assert.equal(selectInventoryIconFile('ancestor tower shield', ['Ancestor Tower Shield inventory icon.png']), 'Ancestor Tower Shield inventory icon.png');
  assert.equal(selectInventoryIconFile('Ancestor Tower Shield', ['Aureate Targe inventory icon.png']), null);
});

/** Builds a fake poe2wiki API fetch serving the given page files, wikitext and file URLs. */
function fakeWikiFetch(options: {
  pages: Record<string, string[] | 'missing'>;
  wikitext?: Record<string, string>;
  fileUrls?: Record<string, string>;
  fail?: (params: URLSearchParams) => Response | null;
}) {
  const calls: { params: URLSearchParams; url: string }[] = [];
  let active = 0;
  let maxActive = 0;
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = String(input);
    const params = new URL(url).searchParams;
    calls.push({ params, url });
    active++;
    maxActive = Math.max(maxActive, active);
    await new Promise((resolve) => setTimeout(resolve, 1));
    active--;

    const failure = options.fail?.(params);
    if (failure) return failure;

    const titles = (params.get('titles') ?? '').split('|').filter(Boolean);
    const prop = params.get('prop');
    const normalized = titles.map((t) => ({ from: t, to: t.replace(/_/g, ' ') }));
    const canonical = normalized.map((n) => n.to);

    if (prop === 'images') {
      const pages = canonical.map((title) => {
        const entry = options.pages[title];
        if (entry === undefined || entry === 'missing') {
          return { ns: 0, title, missing: true };
        }
        return {
          ns: 0,
          title,
          images: entry.map((file) => ({ ns: 6, title: `File:${file}` })),
        };
      });
      return new Response(
        JSON.stringify({
          batchcomplete: true,
          query: {
            normalized: normalized.filter((n) => n.from !== n.to),
            pages,
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }

    if (prop === 'revisions') {
      const pages = canonical.map((title) => ({
        ns: 0,
        title,
        revisions: [{ slots: { main: { content: options.wikitext?.[title] ?? '' } } }],
      }));
      return new Response(
        JSON.stringify({
          batchcomplete: true,
          query: {
            normalized: normalized.filter((n) => n.from !== n.to),
            pages,
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }

    if (prop === 'imageinfo') {
      // Simulate a redirect for `File:Pin inventory icon.png` → `File:Pin I inventory icon.png`.
      const redirects: { from: string; to: string }[] = [];
      const normalized = titles
        .filter((title) => title.replace(/_/g, ' ') !== title)
        .map((title) => ({ from: title, to: title.replace(/_/g, ' ') }));
      const pages = canonical.map((title) => {
        const file = title.replace(/^File:/i, '');
        if (file === 'Pin inventory icon.png') {
          const to = 'File:Pin I inventory icon.png';
          redirects.push({ from: title, to });
          return {
            ns: 6,
            title: to,
            imageinfo: [{ url: options.fileUrls?.['Pin I inventory icon.png'] }],
          };
        }
        const url = options.fileUrls?.[file];
        if (!url) return { ns: 6, title, missing: true };
        return { ns: 6, title, imageinfo: [{ url }] };
      });
      return new Response(
        JSON.stringify({
          batchcomplete: true,
          query: {
            ...(normalized.length ? { normalized } : {}),
            ...(redirects.length ? { redirects } : {}),
            pages,
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }

    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  return { fetchImpl, calls, get maxActive() { return maxActive; } };
}

test('Poe2WikiIconResolver: resolves items/gems/characters, caches on disk and batches requests', async () => {
  const cachePath = tempCachePath();
  const wiki = fakeWikiFetch({
    pages: {
      Bonestorm: ['Bonestorm inventory icon.png', 'Bonestorm skill icon.png'],
      Mageblood: ['Mageblood inventory icon.png', 'Utility Belt inventory icon.png'],
      'Missing Thing': 'missing',
      'Utility Belt': ['Utility Belt inventory icon.png'],
      Impale: ['Bonestorm skill icon.png', 'Impale (support gem) inventory icon.png'],
      'Pure Brutality': ['Brutality I inventory icon.png'],
      Pin: ['Pin inventory icon.png', 'Pin I inventory icon.png'],
      Unresolvable: ['Unrelated inventory icon.png'],
    },
    wikitext: {
      'Pure Brutality': '{{Item\n|name = Pure Brutality\n|metadata_id = Metadata/Items/Gems/SupportGemBrutalityThree\n}}',
    },
    fileUrls: {
      'Bonestorm skill icon.png': 'https://www.poe2wiki.net/images/1/14/Bonestorm_skill_icon.png',
      'Mageblood inventory icon.png': 'https://www.poe2wiki.net/images/c/c0/Mageblood_inventory_icon.png',
      'Utility Belt inventory icon.png': 'https://www.poe2wiki.net/images/d/d3/Utility_Belt_inventory_icon.png',
      'Impale (support gem) inventory icon.png':
        'https://www.poe2wiki.net/images/2/2a/Maim_%28support_gem%29_inventory_icon.png',
      'Brutality I inventory icon.png':
        'https://www.poe2wiki.net/images/8/84/Brutality_I_inventory_icon.png',
      'Pin I inventory icon.png': 'https://www.poe2wiki.net/images/5/5d/Pin_I_inventory_icon.png',
    },
  });

  const resolver = new Poe2WikiIconResolver({
    cachePath,
    fetchImpl: wiki.fetchImpl,
    requestIntervalMs: 0,
  });

  const requests = [
    {
      key: characterIconKey('Witch', 'Blood Mage'),
      kind: 'character' as const,
      className: 'Witch',
      ascendancy: 'Blood Mage',
    },
    {
      key: characterIconKey('Duelist', 'Master at Arms'),
      kind: 'character' as const,
      className: 'Duelist',
      ascendancy: 'Master at Arms',
    },
    { key: characterIconKey('Unknown', ''), kind: 'character' as const, className: 'Unknown', ascendancy: '' },
    { key: gemIconKey('Bonestorm'), kind: 'gem' as const, queries: ['Bonestorm'] },
    { key: gemIconKey('Impale'), kind: 'gem' as const, queries: ['Impale'] },
    { key: gemIconKey('Pure Brutality'), kind: 'gem' as const, queries: ['Pure Brutality'] },
    { key: gemIconKey('Pin'), kind: 'gem' as const, queries: ['Pin'] },
    { key: gemIconKey('Unresolvable'), kind: 'gem' as const, queries: ['Unresolvable'] },
    { key: itemIconKey('Mageblood'), kind: 'item' as const, queries: ['Mageblood', 'Utility Belt'] },
    { key: itemIconKey('Missing Thing'), kind: 'item' as const, queries: ['Missing Thing'] },
    // Duplicate keys in a batch are resolved once.
    { key: gemIconKey('Bonestorm'), kind: 'gem' as const, queries: ['Bonestorm'] },
  ];

  const icons = await resolver.resolveAll(requests);
  await resolver.flush();

  assert.equal(
    icons.get('character:witch|blood mage'),
    'https://www.poe2wiki.net/images/d/da/Blood_Mage_portrait.png',
  );
  assert.equal(
    icons.get('character:duelist|master at arms'),
    'https://www.poe2wiki.net/images/d/dd/Master-at-Arms_portrait.png',
  );
  assert.equal(icons.get('character:unknown|'), null);
  assert.equal(
    icons.get('gem:Bonestorm'),
    'https://www.poe2wiki.net/images/1/14/Bonestorm_skill_icon.png',
  );
  assert.equal(
    icons.get('gem:Impale'),
    'https://www.poe2wiki.net/images/2/2a/Maim_%28support_gem%29_inventory_icon.png',
  );
  assert.equal(
    icons.get('gem:Pure Brutality'),
    'https://www.poe2wiki.net/images/8/84/Brutality_I_inventory_icon.png',
  );
  assert.equal(
    icons.get('gem:Pin'),
    'https://www.poe2wiki.net/images/5/5d/Pin_I_inventory_icon.png',
  );
  assert.equal(icons.get('gem:Unresolvable'), null);
  assert.equal(
    icons.get('item:Mageblood'),
    'https://www.poe2wiki.net/images/c/c0/Mageblood_inventory_icon.png',
  );
  assert.equal(icons.get('item:Missing Thing'), null);

  // Character portraits never hit the network.
  assert.equal(wiki.calls.filter((c) => (c.params.get('titles') ?? '').includes('Blood Mage')).length, 0);
  // Batched: 5 pages in a single images request (one chunk of ≤50 titles).
  assert.equal(wiki.calls.filter((c) => c.params.get('prop') === 'images').length, 1);
  assert.equal(wiki.maxActive, 1);

  // Disk cache: resolved entries and negative entries for both misses.
  const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as {
    version: number;
    entries: Record<string, string | null>;
  };
  assert.equal(saved.version, 3);
  assert.equal(
    saved.entries['gem:Bonestorm'],
    'https://www.poe2wiki.net/images/1/14/Bonestorm_skill_icon.png',
  );
  assert.equal(saved.entries['gem:Unresolvable'], null);
  assert.equal(saved.entries['item:Missing Thing'], null);
  assert.equal(saved.entries['character:unknown|'], null);

  // Fresh resolver with the same cache file: zero network calls.
  const callsBefore = wiki.calls.length;
  const resolver2 = new Poe2WikiIconResolver({ cachePath, fetchImpl: wiki.fetchImpl, requestIntervalMs: 0 });
  const icons2 = await resolver2.resolveAll(requests);
  assert.equal(wiki.calls.length, callsBefore);
  assert.deepEqual(Object.fromEntries(icons2), Object.fromEntries(icons));
});

test('Poe2WikiIconResolver: unique item falls back from name to base type', async () => {
  const wiki = fakeWikiFetch({
    pages: {
      'Some Unique': 'missing',
      'Utility Belt': ['Utility Belt inventory icon.png'],
    },
    fileUrls: {
      'Utility Belt inventory icon.png': 'https://www.poe2wiki.net/images/d/d3/Utility_Belt_inventory_icon.png',
    },
  });
  const resolver = new Poe2WikiIconResolver({
    cachePath: tempCachePath(),
    fetchImpl: wiki.fetchImpl,
    requestIntervalMs: 0,
  });
  const icons = await resolver.resolveAll([
    { key: itemIconKey('Some Unique'), kind: 'item', queries: ['Some Unique', 'Utility Belt'] },
  ]);
  assert.equal(
    icons.get('item:Some Unique'),
    'https://www.poe2wiki.net/images/d/d3/Utility_Belt_inventory_icon.png',
  );
});

test('Poe2WikiIconResolver: retries transient failures and does not cache them', async () => {
  const cachePath = tempCachePath();
  let attempts = 0;
  const wiki = fakeWikiFetch({
    pages: { Bonestorm: ['Bonestorm skill icon.png'] },
    fileUrls: { 'Bonestorm skill icon.png': 'https://www.poe2wiki.net/images/1/14/Bonestorm_skill_icon.png' },
    fail: (params) => {
      if (params.get('prop') !== 'images') return null;
      attempts++;
      if (attempts === 1) return new Response('<html>challenge</html>', { status: 429 });
      if (attempts === 2) return new Response('<html>challenge</html>', { status: 200 });
      return null;
    },
  });
  const resolver = new Poe2WikiIconResolver({
    cachePath,
    fetchImpl: wiki.fetchImpl,
    requestIntervalMs: 0,
    maxRetries: 3,
  });
  const icons = await resolver.resolveAll([{ key: gemIconKey('Bonestorm'), kind: 'gem', queries: ['Bonestorm'] }]);
  await resolver.flush();
  assert.equal(
    icons.get('gem:Bonestorm'),
    'https://www.poe2wiki.net/images/1/14/Bonestorm_skill_icon.png',
  );
  assert.equal(attempts, 3);

  // Persistent failure: transient, not cached.
  const failingWiki = fakeWikiFetch({
    pages: { Bonestorm: ['Bonestorm skill icon.png'] },
    fail: () => new Response('<html>challenge</html>', { status: 429 }),
  });
  const failingCachePath = tempCachePath();
  const failing = new Poe2WikiIconResolver({
    cachePath: failingCachePath,
    fetchImpl: failingWiki.fetchImpl,
    requestIntervalMs: 0,
    maxRetries: 2,
  });
  const failedIcons = await failing.resolveAll([
    { key: gemIconKey('Bonestorm'), kind: 'gem', queries: ['Bonestorm'] },
  ]);
  await failing.flush();
  assert.equal(failedIcons.get('gem:Bonestorm'), null);
  assert.equal(fs.existsSync(failingCachePath), false);
});

test('Poe2WikiIconResolver: disabled mode never calls fetch but resolves portraits', async () => {
  let called = false;
  const fakeFetch = (async () => {
    called = true;
    return new Response('', { status: 200 });
  }) as typeof fetch;
  const resolver = new Poe2WikiIconResolver({
    cachePath: tempCachePath(),
    fetchImpl: fakeFetch,
    enabled: false,
  });
  const icons = await resolver.resolveAll([
    { key: gemIconKey('X'), kind: 'gem', queries: ['X'] },
    {
      key: characterIconKey('Monk', 'Acolyte of Chayula'),
      kind: 'character',
      className: 'Monk',
      ascendancy: 'Acolyte of Chayula',
    },
  ]);
  assert.equal(icons.get('gem:X'), null);
  assert.equal(
    icons.get('character:monk|acolyte of chayula'),
    'https://www.poe2wiki.net/images/9/9f/Acolyte_of_Chayula_portrait.png',
  );
  assert.equal(called, false);
});

test('Poe2WikiIconResolver: falls back to the infobox inventory_icon for renamed bases and gems', async () => {
  const wiki = fakeWikiFetch({
    pages: {
      // The page lists icons of other items too: the `inventory_icon` field picks the right one.
      'Tawhoan Tower Shield': [
        'Aureate Targe inventory icon.png',
        'Laminate Buckler inventory icon.png',
        'Ancestor Tower Shield inventory icon.png',
      ],
      'Blinding Potency': ['Surprise Attack inventory icon.png'],
    },
    wikitext: {
      'Tawhoan Tower Shield':
        '{{Item\n|name = Tawhoan Tower Shield\n|metadata_id = Metadata/Items/Armours/Shields/FourShieldStr10Endgame\n|inventory_icon = Ancestor Tower Shield\n}}',
      'Blinding Potency':
        '{{Item\n|name = Blinding Potency\n|metadata_id = Metadata/Items/Gems/SupportGemBlindTwo\n|inventory_icon = Surprise Attack\n}}',
    },
    fileUrls: {
      'Ancestor Tower Shield inventory icon.png':
        'https://www.poe2wiki.net/images/4/4d/Ancestor_Tower_Shield_inventory_icon.png',
      'Surprise Attack inventory icon.png':
        'https://www.poe2wiki.net/images/7/7e/Surprise_Attack_inventory_icon.png',
    },
  });
  const resolver = new Poe2WikiIconResolver({
    cachePath: tempCachePath(),
    fetchImpl: wiki.fetchImpl,
    requestIntervalMs: 0,
  });
  const icons = await resolver.resolveAll([
    { key: itemIconKey('Tawhoan Tower Shield'), kind: 'item', queries: ['Tawhoan Tower Shield'] },
    { key: gemIconKey('Blinding Potency'), kind: 'gem', queries: ['Blinding Potency'] },
  ]);
  await resolver.flush();
  assert.equal(
    icons.get('item:Tawhoan Tower Shield'),
    'https://www.poe2wiki.net/images/4/4d/Ancestor_Tower_Shield_inventory_icon.png',
  );
  assert.equal(
    icons.get('gem:Blinding Potency'),
    'https://www.poe2wiki.net/images/7/7e/Surprise_Attack_inventory_icon.png',
  );
  // Item and gem candidates share a single wikitext batch request.
  const wikitextCalls = wiki.calls.filter((c) => c.params.get('prop') === 'revisions');
  assert.equal(wikitextCalls.length, 1);
  const titles = (wikitextCalls[0]!.params.get('titles') ?? '').split('|');
  assert.ok(titles.includes('Tawhoan Tower Shield'));
  assert.ok(titles.includes('Blinding Potency'));
});

test('Poe2WikiIconResolver: resolves runic-prefixed bases through the ordinary base page', async () => {
  const cachePath = tempCachePath();
  const wiki = fakeWikiFetch({
    pages: {
      'Runeforged Feathered Raiment': 'missing',
      'Feathered Raiment': ['Mystic Raiment inventory icon.png'],
      'Runeforged Kamasan Tiara': 'missing',
      'Kamasan Tiara': ['Feathered Tiara inventory icon.png'],
      'Runemastered Feathered Robe': 'missing',
      'Feathered Robe': ['Feathered Robe inventory icon.png'],
    },
    wikitext: {
      'Feathered Raiment':
        '{{Item\n|name = Feathered Raiment\n|inventory_icon = Mystic Raiment\n}}',
      'Kamasan Tiara': '{{Item\n|name = Kamasan Tiara\n|inventory_icon = Feathered Tiara\n}}',
    },
    fileUrls: {
      'Mystic Raiment inventory icon.png':
        'https://www.poe2wiki.net/images/4/4d/Mystic_Raiment_inventory_icon.png',
      'Feathered Tiara inventory icon.png':
        'https://www.poe2wiki.net/images/7/7e/Feathered_Tiara_inventory_icon.png',
      'Feathered Robe inventory icon.png':
        'https://www.poe2wiki.net/images/d/d3/Feathered_Robe_inventory_icon.png',
    },
  });
  const resolver = new Poe2WikiIconResolver({
    cachePath,
    fetchImpl: wiki.fetchImpl,
    requestIntervalMs: 0,
  });
  const icons = await resolver.resolveAll([
    {
      key: itemIconKey('Feathered Raiment'),
      kind: 'item',
      queries: ['Feathered Raiment', 'Runeforged Feathered Raiment'],
    },
    {
      key: itemIconKey('Kamasan Tiara'),
      kind: 'item',
      queries: ['Kamasan Tiara', 'Runeforged Kamasan Tiara'],
    },
    {
      key: itemIconKey('Feathered Robe'),
      kind: 'item',
      queries: ['Feathered Robe', 'Runemastered Feathered Robe'],
    },
  ]);
  await resolver.flush();

  const raimentUrl =
    'https://www.poe2wiki.net/images/4/4d/Mystic_Raiment_inventory_icon.png';
  const tiaraUrl =
    'https://www.poe2wiki.net/images/7/7e/Feathered_Tiara_inventory_icon.png';
  const robeUrl =
    'https://www.poe2wiki.net/images/d/d3/Feathered_Robe_inventory_icon.png';
  assert.equal(icons.get('item:Feathered Raiment'), raimentUrl);
  assert.equal(icons.get('item:Kamasan Tiara'), tiaraUrl);
  assert.equal(icons.get('item:Feathered Robe'), robeUrl);

  const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as {
    version: number;
    entries: Record<string, string | null>;
  };
  assert.equal(saved.version, 3);
  assert.equal(saved.entries['item:Feathered Raiment'], raimentUrl);
  assert.equal(saved.entries['item:Kamasan Tiara'], tiaraUrl);
  assert.equal(saved.entries['item:Feathered Robe'], robeUrl);
});

test('Poe2WikiIconResolver: ignores cache entries from older algorithm versions', async () => {
  const cachePath = tempCachePath();
  // Version 2 cache with stale negative entries (e.g. runic bases cached as misses): ignored by v3.
  fs.writeFileSync(
    cachePath,
    JSON.stringify({
      version: 2,
      entries: {
        'item:Feathered Raiment': null,
        'item:Tawhoan Tower Shield': null,
        'item:Legacy Entry': 'https://www.poe2wiki.net/images/old/old.png',
      },
    }),
  );
  const wiki = fakeWikiFetch({
    pages: {
      'Tawhoan Tower Shield': ['Ancestor Tower Shield inventory icon.png'],
      'Feathered Raiment': ['Mystic Raiment inventory icon.png'],
    },
    wikitext: {
      'Tawhoan Tower Shield': '{{Item\n|inventory_icon = Ancestor Tower Shield\n}}',
      'Feathered Raiment': '{{Item\n|inventory_icon = Mystic Raiment\n}}',
    },
    fileUrls: {
      'Ancestor Tower Shield inventory icon.png':
        'https://www.poe2wiki.net/images/4/4d/Ancestor_Tower_Shield_inventory_icon.png',
      'Mystic Raiment inventory icon.png':
        'https://www.poe2wiki.net/images/4/4d/Mystic_Raiment_inventory_icon.png',
    },
  });
  const resolver = new Poe2WikiIconResolver({
    cachePath,
    fetchImpl: wiki.fetchImpl,
    requestIntervalMs: 0,
  });
  const icons = await resolver.resolveAll([
    { key: itemIconKey('Tawhoan Tower Shield'), kind: 'item', queries: ['Tawhoan Tower Shield'] },
    {
      key: itemIconKey('Feathered Raiment'),
      kind: 'item',
      queries: ['Feathered Raiment', 'Runeforged Feathered Raiment'],
    },
  ]);
  await resolver.flush();
  assert.equal(
    icons.get('item:Tawhoan Tower Shield'),
    'https://www.poe2wiki.net/images/4/4d/Ancestor_Tower_Shield_inventory_icon.png',
  );
  assert.equal(
    icons.get('item:Feathered Raiment'),
    'https://www.poe2wiki.net/images/4/4d/Mystic_Raiment_inventory_icon.png',
  );
  // The cache file is rewritten in the current format without stale entries.
  const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as {
    version: number;
    entries: Record<string, string | null>;
  };
  assert.equal(saved.version, 3);
  assert.deepEqual(Object.keys(saved.entries).sort(), [
    'item:Feathered Raiment',
    'item:Tawhoan Tower Shield',
  ]);

  // A versioned file written by a future version is ignored as well.
  const futurePath = tempCachePath();
  fs.writeFileSync(
    futurePath,
    JSON.stringify({ version: 99, entries: { 'item:Tawhoan Tower Shield': null } }),
  );
  const resolver2 = new Poe2WikiIconResolver({
    cachePath: futurePath,
    fetchImpl: wiki.fetchImpl,
    requestIntervalMs: 0,
  });
  const icons2 = await resolver2.resolveAll([
    { key: itemIconKey('Tawhoan Tower Shield'), kind: 'item', queries: ['Tawhoan Tower Shield'] },
  ]);
  await resolver2.flush();
  assert.equal(
    icons2.get('item:Tawhoan Tower Shield'),
    'https://www.poe2wiki.net/images/4/4d/Ancestor_Tower_Shield_inventory_icon.png',
  );
});

test('Poe2DbIconResolver: legacy unversioned cache file is migrated in place', async () => {
  const cachePath = tempCachePath();
  const legacyUrl = 'https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonestorm.webp';
  fs.writeFileSync(cachePath, JSON.stringify({ 'gem:Bonestorm': legacyUrl }));

  let called = false;
  const fakeFetch = (async () => {
    called = true;
    return new Response('', { status: 200 });
  }) as typeof fetch;
  const resolver = new Poe2DbIconResolver({ cachePath, fetchImpl: fakeFetch });
  const icons = await resolver.resolveAll([
    { key: gemIconKey('Bonestorm'), kind: 'gem', queries: ['Bonestorm'] },
    {
      key: characterIconKey('Witch', 'Blood Mage'),
      kind: 'character',
      className: 'Witch',
      ascendancy: 'Blood Mage',
    },
  ]);
  await resolver.flush();
  assert.equal(called, false);
  assert.equal(icons.get('gem:Bonestorm'), legacyUrl);

  // The legacy entry is kept and the file is rewritten in the versioned format.
  const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as {
    version: number;
    entries: Record<string, string | null>;
  };
  assert.equal(saved.version, 1);
  assert.equal(saved.entries['gem:Bonestorm'], legacyUrl);
  assert.equal(
    saved.entries['character:witch|blood mage'],
    'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/IconIntFour_Witch2.webp',
  );
});
