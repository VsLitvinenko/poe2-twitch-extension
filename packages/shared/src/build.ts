/** Shared DTOs for a parsed Path of Building (PoB2) build. */

export type ItemRarity = 'NORMAL' | 'MAGIC' | 'RARE' | 'UNIQUE';

export interface ItemPropertyDto {
  name: string;
  value: string;
}

/** Mod flags recognized from PoB tags, in display order. */
export const ITEM_MOD_FLAGS = [
  'fractured',
  'desecrated',
  'crafted',
  'custom',
  'enchant',
  'rune',
] as const;

export type ItemModFlag = (typeof ITEM_MOD_FLAGS)[number];

/** Human-readable labels for the mod flag badges. */
export const ITEM_MOD_FLAG_LABELS: Record<ItemModFlag, string> = {
  fractured: 'Fractured',
  desecrated: 'Desecrated',
  crafted: 'Crafted',
  custom: 'Custom',
  enchant: 'Enchant',
  rune: 'Rune',
};

export type ItemModKind = 'prefix' | 'suffix';

export interface ItemModDto {
  /** Cleaned modifier text with the rolled value substituted. */
  text: string;
  /** Mod type from the PoB tag; `null` for implicits and untagged mods. */
  kind: ItemModKind | null;
  /** Flags extracted from PoB tags. */
  flags: ItemModFlag[];
}

/** PoB runic base variants (`Runeforged ...`, `Runemastered ...`) use the ordinary base icon. */
export const RUNIC_BASE_PREFIX_RE = /^(?:Runeforged|Runemastered)\s+/i;

/** Removes a leading runic base prefix, keeping the name intact when there is no valid remainder. */
export function stripRunicBasePrefix(name: string): string {
  const trimmed = name.trim();
  const stripped = trimmed.replace(RUNIC_BASE_PREFIX_RE, '').trim();
  return stripped || trimmed;
}

export interface ItemDto {
  /** Slot label as used by PoB, e.g. `Weapon 1`, `Helmet`, `Ring 1`; `Jewel N` for socketed jewels. */
  slot: string;
  rarity: ItemRarity;
  /** Unique/rare name, or full name for magic/normal items. */
  name: string;
  baseType: string;
  itemLevel: number | null;
  quality: number | null;
  levelReq: number | null;
  corrupted: boolean;
  twiceCorrupted: boolean;
  mirrored: boolean;
  crafted: boolean;
  properties: ItemPropertyDto[];
  implicits: ItemModDto[];
  explicits: ItemModDto[];
  runes: string[];
  sockets: string[];
  grantsSkills: string[];
  iconUrl: string | null;
  rawText: string;
}

export interface GemDto {
  name: string;
  gemId: string;
  skillId: string;
  variantId: string;
  level: number;
  quality: number;
  enabled: boolean;
  isSupport: boolean;
  iconUrl: string | null;
}

export interface SkillGroupDto {
  /** 1-based index of the socket group in the active skill set. */
  index: number;
  label: string;
  enabled: boolean;
  isMain: boolean;
  source: string | null;
  slot: string | null;
  /** 1-based weapon sets in which this group is active (e.g. `[1, 2, 3]` = every set). */
  weaponSets: number[];
  gems: GemDto[];
}

export interface PassiveNodeRefDto {
  id: number;
  name: string;
  stats: string[];
  ascendancyName?: string;
}

export interface VariantOverrideDto {
  nodeId: number;
  effectId: number;
  name: string;
  stats: string[];
}

export interface AttributeOverrideDto {
  strNodes: number[];
  dexNodes: number[];
  intNodes: number[];
}

export interface JewelSocketDto {
  nodeId: number;
  itemId: number;
}

export interface PassivesSummaryDto {
  keystones: PassiveNodeRefDto[];
  ascendancyNotables: PassiveNodeRefDto[];
  notables: PassiveNodeRefDto[];
  jewelSockets: PassiveNodeRefDto[];
}

export interface WeaponSetNodesDto {
  /** 1-based weapon set. */
  weaponSet: number;
  nodeIds: number[];
}

export interface PassivesDto {
  allocatedNodeIds: number[];
  classStartNodeId: number | null;
  ascendStartNodeId: number | null;
  attributeOverride: AttributeOverrideDto;
  variantOverrides: VariantOverrideDto[];
  jewelSockets: JewelSocketDto[];
  /** Passive nodes allocated only in a specific weapon set (`<WeaponSetN nodes="…">`). Jewel sockets are never listed here. */
  weaponSetNodes: WeaponSetNodesDto[];
  summary: PassivesSummaryDto;
}

export interface StatDto {
  key: string;
  value: number;
}

export interface BuildMetaDto {
  className: string;
  ascendancy: string;
  level: number;
  /** 1-based index of the main skill group, or null. */
  mainSkillGroup: number | null;
  mainSkillName: string | null;
  treeVersion: string;
  characterName?: string;
  /** Character note shown to viewers; present only in the viewer response and only when `showNote` is enabled. */
  note?: string;
  /** Character portrait URL resolved by the EBS (ascendancy portrait, else class portrait), or null. */
  iconUrl: string | null;
}

export interface BuildDto {
  meta: BuildMetaDto;
  stats: StatDto[];
  items: ItemDto[];
  /** Jewels socketed in allocated passive-tree sockets of the active spec (`Jewel 1`, `Jewel 2`, …). */
  jewels: ItemDto[];
  /** Active weapon set of the active item set (1-based, e.g. 1, 2 or 3). */
  weaponSet: number;
  /** Total number of available weapon sets (at least 2; 3+ with `Gain an additional Weapon Set`). */
  weaponSetCount: number;
  skillGroups: SkillGroupDto[];
  passives: PassivesDto;
}
