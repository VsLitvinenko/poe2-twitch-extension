/** Shared DTOs for a parsed Path of Building (PoB2) build. */

export type ItemRarity = 'NORMAL' | 'MAGIC' | 'RARE' | 'UNIQUE';

export interface ItemPropertyDto {
  name: string;
  value: string;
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
  implicits: string[];
  explicits: string[];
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

export interface PassivesDto {
  allocatedNodeIds: number[];
  classStartNodeId: number | null;
  ascendStartNodeId: number | null;
  attributeOverride: AttributeOverrideDto;
  variantOverrides: VariantOverrideDto[];
  jewelSockets: JewelSocketDto[];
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
  poeNinjaUrl?: string;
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
  /** Active weapon set of the active item set (1 or 2). */
  weaponSet: 1 | 2;
  skillGroups: SkillGroupDto[];
  passives: PassivesDto;
}
