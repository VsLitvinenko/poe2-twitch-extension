/** PoB item slot labels shared by the EBS parser and the overlay UI. */
export const ITEM_SLOTS = [
  'Weapon 1',
  'Weapon 1 Swap',
  'Weapon 2',
  'Weapon 2 Swap',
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

/** Slots that switch when the active weapon set changes (Weapon 1/2 ↔ Swap). */
export const WEAPON_SET_SLOTS: readonly ItemSlot[] = [
  'Weapon 1',
  'Weapon 1 Swap',
  'Weapon 2',
  'Weapon 2 Swap',
];

/** Charm slots, in display order. */
export const CHARM_SLOTS: readonly ItemSlot[] = [
  'Charm 1',
  'Charm 2',
  'Charm 3',
  'Charm 4',
  'Charm 5',
  'Charm 6',
];
