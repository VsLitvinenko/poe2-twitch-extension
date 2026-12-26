/** PoB item slot labels shared by the EBS parser and the overlay UI. */
export const WEAPON_SLOT_BASES = ['Weapon 1', 'Weapon 2'] as const;

export type WeaponSlotBase = (typeof WEAPON_SLOT_BASES)[number];

export const ITEM_SLOTS = [
  'Weapon 1',
  'Weapon 1 Swap',
  'Weapon 1 Set 3',
  'Weapon 2',
  'Weapon 2 Swap',
  'Weapon 2 Set 3',
  'Helmet',
  'Body Armour',
  'Gloves',
  'Boots',
  'Amulet',
  'Ring 1',
  'Ring 2',
  'Ring 3',
  'Belt',
  'Charm 1',
  'Charm 2',
  'Charm 3',
  'Charm 4',
  'Charm 5',
  'Charm 6',
  'Flask 1',
  'Flask 2',
] as const;

export type ItemSlot = (typeof ITEM_SLOTS)[number];

/** Known slots that switch when the active weapon set changes. */
export const WEAPON_SET_SLOTS: readonly ItemSlot[] = [
  'Weapon 1',
  'Weapon 1 Swap',
  'Weapon 1 Set 3',
  'Weapon 2',
  'Weapon 2 Swap',
  'Weapon 2 Set 3',
];

/**
 * Returns the 1-based weapon set a weapon slot belongs to
 * (`Weapon 1` / `Weapon 2` → 1, `… Swap` → 2, `… Set N` → N), or `null` for non-weapon slots.
 */
export function weaponSetSlotOf(slotName: string): number | null {
  if ((WEAPON_SLOT_BASES as readonly string[]).includes(slotName)) return 1;
  const match = /^Weapon [12] (Swap|Set (\d+))$/.exec(slotName);
  if (!match) return null;
  if (match[1] === 'Swap') return 2;
  const set = Number(match[2]);
  return Number.isInteger(set) && set >= 3 ? set : null;
}

/** Whether `slotName` is a weapon slot switched by the active weapon set (including future `Set N` slots). */
export function isWeaponSetSlot(slotName: string): boolean {
  return weaponSetSlotOf(slotName) !== null;
}

/**
 * Whether `slotName` is a known item slot label: one of `ITEM_SLOTS` or a weapon-set slot
 * of a future set (`Weapon 1 Set 4`, …).
 */
export function isKnownItemSlot(slotName: string): boolean {
  return (ITEM_SLOTS as readonly string[]).includes(slotName) || isWeaponSetSlot(slotName);
}

/**
 * Whether an item slot is active in the given weapon set: weapon slots follow the active set,
 * every other slot (and any non-item slot) is always active.
 */
export function isSlotActiveInWeaponSet(slotName: string, weaponSet: number): boolean {
  const slotWeaponSet = weaponSetSlotOf(slotName);
  return slotWeaponSet === null || slotWeaponSet === weaponSet;
}

/** PoB slot label for a weapon slot base in the given 1-based weapon set. */
export function weaponSlotLabel(base: WeaponSlotBase, weaponSet: number): string {
  if (weaponSet <= 1) return base;
  if (weaponSet === 2) return `${base} Swap`;
  return `${base} Set ${weaponSet}`;
}

/** Charm slots, in display order. */
export const CHARM_SLOTS: readonly ItemSlot[] = [
  'Charm 1',
  'Charm 2',
  'Charm 3',
  'Charm 4',
  'Charm 5',
  'Charm 6',
];
