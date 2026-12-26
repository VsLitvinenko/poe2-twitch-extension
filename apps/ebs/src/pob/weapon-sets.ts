import { weaponSetSlotOf } from '@poe2-twitch/shared';
import type { WeaponSetNodesDto } from '@poe2-twitch/shared';

/**
 * Extensible table of mod/stat lines that grant additional weapon sets.
 * Each matching line adds `additional` sets. New sources only require a new rule
 * (the same wording as PoB's `ModParser` flag `AdditionalWeaponSet`).
 */
export const WEAPON_SET_BONUS_RULES: readonly { pattern: RegExp; additional: number }[] = [
  { pattern: /^gain an additional weapon set$/i, additional: 1 },
];

/** Sums additional weapon sets granted by the given mod/stat lines. */
export function additionalWeaponSetsFromMods(mods: Iterable<string>): number {
  let total = 0;
  for (const raw of mods) {
    const mod = raw.trim();
    if (!mod) continue;
    for (const rule of WEAPON_SET_BONUS_RULES) {
      if (rule.pattern.test(mod)) total += rule.additional;
    }
  }
  return total;
}

export interface WeaponSetCountInput {
  /** Active weapon set of the active item set (1-based). */
  activeWeaponSet: number;
  /** Stats of allocated passive nodes (including variant overrides). */
  allocatedNodeStats: Iterable<string>;
  /** Mod lines of items equipped in the active item set (plus socketed jewels). */
  equippedItemMods: Iterable<string>;
  /** `<WeaponSetN nodes="…">` groups parsed from the active spec. */
  weaponSetNodes: readonly WeaponSetNodesDto[];
  /** Names of slots in the active `ItemSet` that hold an item. */
  filledSlotNames: Iterable<string>;
}

/**
 * Resolves the total number of weapon sets: 2 by default, plus one per
 * `Gain an additional Weapon Set` source (passive node stats or item mods), and at
 * least the highest set referenced by the active item set, the spec's weapon-set
 * nodes or a filled `Weapon N Set M` slot.
 */
export function resolveWeaponSetCount(input: WeaponSetCountInput): number {
  let count = Math.max(2, Math.trunc(input.activeWeaponSet) || 1);

  count += additionalWeaponSetsFromMods(input.allocatedNodeStats);
  count += additionalWeaponSetsFromMods(input.equippedItemMods);

  for (const group of input.weaponSetNodes) {
    if (group.nodeIds.length > 0) count = Math.max(count, group.weaponSet);
  }
  for (const slotName of input.filledSlotNames) {
    const set = weaponSetSlotOf(slotName);
    if (set !== null) count = Math.max(count, set);
  }

  return count;
}
