import type { ItemDto, ItemModDto, PassiveNodeRefDto, PassivesDto } from './build.js';

const BONDED_MOD_PREFIX_RE = /^Bonded:/i;
const WISDOM_OF_THE_MAJI_NAME = 'wisdom of the maji';
const BONDED_BENEFIT_STAT_RE = /Gain the benefits of Bonded modifiers/i;
const FOX_IDOL_RE = /^Fox Idol$/i;

export type BondedModLike = Pick<ItemModDto, 'text'>;
export type BondedItemLike = Pick<ItemDto, 'slot' | 'runes'>;
export type BondedPassivesLike = Pick<PassivesDto, 'summary'>;

/** Modifiers granted by Runes/Idols with the `Bonded:` prefix. */
export function isBondedMod(mod: BondedModLike): boolean {
  return BONDED_MOD_PREFIX_RE.test(mod.text.trimStart());
}

/** Whether the allocated passives include the Shaman notable that enables Bonded modifiers. */
export function hasWisdomOfTheMaji(passives: BondedPassivesLike): boolean {
  const nodes: PassiveNodeRefDto[] = [
    ...passives.summary.ascendancyNotables,
    ...passives.summary.notables,
    ...passives.summary.keystones,
  ];
  return nodes.some(
    (node) =>
      node.name.trim().toLowerCase() === WISDOM_OF_THE_MAJI_NAME ||
      node.stats.some((stat) => BONDED_BENEFIT_STAT_RE.test(stat)),
  );
}

/** Fox Idol enables Bonded modifiers of other Idols socketed in the same Body Armour. */
export function hasFoxIdolInBodyArmour(item: BondedItemLike): boolean {
  return item.slot === 'Body Armour' && item.runes.some((rune) => FOX_IDOL_RE.test(rune.trim()));
}

/** Bonded modifiers are shown only when they can work for the current build and item. */
export function shouldShowBondedMods(item: BondedItemLike, passives: BondedPassivesLike): boolean {
  return hasWisdomOfTheMaji(passives) || hasFoxIdolInBodyArmour(item);
}
