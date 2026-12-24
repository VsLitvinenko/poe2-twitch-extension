import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  IconResolver,
  extractGemIcon,
  extractItemIcon,
  gemIconKey,
  itemIconKey,
  poe2dbPageUrl,
  poe2dbSlug,
} from '../src/icons/icon-resolver.js';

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

test('IconResolver: resolves, caches on disk, negative-caches, respects concurrency and retries', async () => {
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

  const resolver = new IconResolver({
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
  const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as Record<string, string | null>;
  assert.equal(saved['gem:Bonestorm'], 'https://cdn.poe2db.tw/image/art/2dart/skillicons/4k/witchbonestorm.webp');
  assert.equal(saved['item:Mageblood'], 'https://cdn.poe2db.tw/image/Art/2DItems/Belts/Uniques/Mageblood.webp');
  assert.equal(saved['item:Missing Thing'], null);
  assert.equal(saved['item:Unresolvable'], null);

  // Fresh resolver with the same cache file: zero network calls.
  const callsBefore = calls.length;
  const resolver2 = new IconResolver({ cachePath, fetchImpl: fakeFetch });
  const icons2 = await resolver2.resolveAll(requests);
  assert.equal(calls.length, callsBefore);
  assert.deepEqual(Object.fromEntries(icons2), Object.fromEntries(icons));
});

test('IconResolver: unique item falls back from name to base type', async () => {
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

  const resolver = new IconResolver({ cachePath, fetchImpl: fakeFetch });
  const icons = await resolver.resolveAll([
    { key: itemIconKey('Some Unique'), kind: 'item', queries: ['Some Unique', 'Utility Belt'] },
  ]);
  assert.equal(
    icons.get('item:Some Unique'),
    'https://cdn.poe2db.tw/image/Art/2DItems/Belts/Basetypes/UtilityBelt.webp',
  );
});

test('IconResolver: disabled mode never calls fetch', async () => {
  let called = false;
  const fakeFetch = (async () => {
    called = true;
    return new Response('', { status: 200 });
  }) as typeof fetch;
  const resolver = new IconResolver({ cachePath: tempCachePath(), fetchImpl: fakeFetch, enabled: false });
  const icons = await resolver.resolveAll([{ key: 'gem:X', kind: 'gem', queries: ['X'] }]);
  assert.equal(icons.get('gem:X'), null);
  assert.equal(called, false);
});
