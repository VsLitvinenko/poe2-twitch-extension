import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  hasFoxIdolInBodyArmour,
  hasWisdomOfTheMaji,
  isBondedMod,
  shouldShowBondedMods,
  type PassiveNodeRefDto,
  type PassivesDto,
} from '@poe2-twitch/shared';
import { parseBuild } from '../src/pob/parse.js';

const fixtureCode = fs
  .readFileSync(path.join(import.meta.dirname, 'fixtures', 'pob-code.txt'), 'utf8')
  .trim();

function passivesWith(notables: PassiveNodeRefDto[] = []): Pick<PassivesDto, 'summary'> {
  return {
    summary: {
      ascendancyNotables: notables,
      notables: [],
      keystones: [],
      jewelSockets: [],
    },
  };
}

const wisdomOfTheMaji: PassiveNodeRefDto = {
  id: 42253,
  name: 'Wisdom of the Maji',
  stats: ['Gain the benefits of Bonded modifiers on Runes and Idols'],
  ascendancyName: 'Shaman',
};

test('isBondedMod: matches only the Bonded modifier prefix', () => {
  assert.equal(isBondedMod({ text: 'Bonded: +60 to maximum Life' }), true);
  assert.equal(isBondedMod({ text: '  bonded: +20 to maximum Mana' }), true);
  assert.equal(isBondedMod({ text: '+60 to maximum Life' }), false);
  assert.equal(
    isBondedMod({ text: 'Other Idols socketed in this item gain the benefits of their Bonded modifiers' }),
    false,
  );
});

test('hasWisdomOfTheMaji: detects the allocated Shaman notable by name or stat', () => {
  assert.equal(hasWisdomOfTheMaji(passivesWith()), false);
  assert.equal(hasWisdomOfTheMaji(passivesWith([wisdomOfTheMaji])), true);
  assert.equal(
    hasWisdomOfTheMaji(
      passivesWith([
        {
          id: 1,
          name: 'Renamed notable',
          stats: ['Gain the benefits of Bonded modifiers on Runes and Idols'],
        },
      ]),
    ),
    true,
  );
  assert.equal(
    hasWisdomOfTheMaji(
      passivesWith([{ id: 2, name: 'Other notable', stats: ['10% increased Movement Speed'] }]),
    ),
    false,
  );
});

test('hasFoxIdolInBodyArmour: requires the Body Armour slot and a Fox Idol socketed', () => {
  assert.equal(
    hasFoxIdolInBodyArmour({ slot: 'Body Armour', runes: ['Perfect Iron Rune', 'Fox Idol'] }),
    true,
  );
  assert.equal(hasFoxIdolInBodyArmour({ slot: 'Body Armour', runes: [' fox idol '] }), true);
  assert.equal(
    hasFoxIdolInBodyArmour({ slot: 'Body Armour', runes: ['Perfect Iron Rune'] }),
    false,
  );
  assert.equal(hasFoxIdolInBodyArmour({ slot: 'Helmet', runes: ['Fox Idol'] }), false);
});

test('fixture: Blood Mage has no active Bonded modifiers on Bramble Suit', async () => {
  const build = await parseBuild({ code: fixtureCode });
  const body = build.items.find((item) => item.slot === 'Body Armour')!;

  assert.equal(body.name, 'Bramble Suit');
  assert.deepEqual(
    body.implicits.filter(isBondedMod).map((mod) => mod.text),
    ['Bonded: +60 to maximum Life', 'Bonded: +60 to maximum Mana'],
  );
  assert.equal(shouldShowBondedMods(body, build.passives), false);

  const shamanPassives = {
    ...build.passives,
    summary: { ...build.passives.summary, ascendancyNotables: [wisdomOfTheMaji] },
  };
  assert.equal(shouldShowBondedMods(body, shamanPassives), true);
});

test('shouldShowBondedMods: Fox Idol enables Bonded modifiers only on its Body Armour', () => {
  const bodyWithFoxIdol = {
    slot: 'Body Armour',
    runes: ['Fox Idol', 'Ox Idol'],
  };
  const bodyWithoutFoxIdol = {
    slot: 'Body Armour',
    runes: ['Perfect Iron Rune'],
  };
  const helmetWithFoxIdol = {
    slot: 'Helmet',
    runes: ['Fox Idol'],
  };

  assert.equal(shouldShowBondedMods(bodyWithFoxIdol, passivesWith()), true);
  assert.equal(shouldShowBondedMods(bodyWithoutFoxIdol, passivesWith()), false);
  assert.equal(shouldShowBondedMods(helmetWithFoxIdol, passivesWith()), false);
  assert.equal(
    shouldShowBondedMods(bodyWithoutFoxIdol, passivesWith([wisdomOfTheMaji])),
    true,
  );
  assert.equal(
    shouldShowBondedMods(helmetWithFoxIdol, passivesWith([wisdomOfTheMaji])),
    true,
  );
});
