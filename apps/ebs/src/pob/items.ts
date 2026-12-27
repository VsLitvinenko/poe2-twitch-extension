import type {
  ItemDto,
  ItemModDto,
  ItemModFlag,
  ItemModKind,
  ItemPropertyDto,
  ItemRarity,
  JewelSocketDto,
} from '@poe2-twitch/shared';
import { isKnownItemSlot, isSlotActiveInWeaponSet } from '@poe2-twitch/shared';
import { isBaseName, resolveMagicBaseType } from './item-bases.js';
import { toNumber } from './util.js';
import type { PobItemXml, PobItemsXml } from './xml-types.js';

/** Item header lines like `Energy Shield: 328` that are shown as properties in the tooltip. */
const PROPERTY_KEYS = new Set([
  'Energy Shield',
  'Armour',
  'Evasion',
  'Evasion Rating',
  'Charm Slots',
  'Spirit',
  'Ward',
  'Runic Ward',
  'Physical Damage',
  'Elemental Damage',
  'Chaos Damage',
  'Critical Hit Chance',
  'Critical Hit Range',
  'Attacks per Second',
  'Weapon Range',
  'Reload Time',
  'Chance to Block',
  'Block chance',
]);

const FLAG_LINES = new Set([
  'Corrupted',
  'Twice Corrupted',
  'Mirrored',
  'Sanctified',
  'Desecrated Prefix',
  'Desecrated Suffix',
]);

const SPEC_LINE_RE = /^[A-Za-z][A-Za-z ()%]*:/;
const GRANTS_SKILL_PREFIX = 'Grants Skill:';
const RANGE_TAG_RE = /\{range:([^}]+)\}/;
const RANGE_VALUE_RE = /([+-]?)\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)/g;
const VALUE_WITH_RANGE_RE = /(\d+(?:\.\d+)?)\((-?\d+(?:\.\d+)?)\)/g;
const TAG_RE = /\{([^}]*)\}/g;

/** Mod flags recognized from PoB tags, in display order. */
const MOD_FLAG_ORDER: readonly ItemModFlag[] = [
  'fractured',
  'desecrated',
  'crafted',
  'custom',
  'enchant',
  'rune',
];

/** Parsed fields of a single item's clipboard text (no slot / icon). */
export interface ParsedItem {
  rarity: ItemRarity;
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
  rawText: string;
}

function normalizeRarity(raw: string): ItemRarity {
  const upper = raw.trim().toUpperCase();
  if (upper === 'MAGIC' || upper === 'RARE' || upper === 'UNIQUE' || upper === 'NORMAL') return upper;
  if (upper === 'RELIC') return 'UNIQUE';
  return 'NORMAL';
}

function isSpecLine(line: string): boolean {
  return SPEC_LINE_RE.test(line) || /^Requires\b/.test(line);
}

/** Splits every `{…}` tag of a raw PoB modifier line into comma-separated tokens. */
function tagTokens(rawLine: string): string[] {
  const tokens: string[] = [];
  for (const match of rawLine.matchAll(/\{([^}]*)\}/g)) {
    for (const part of (match[1] ?? '').split(',')) {
      const token = part.trim();
      if (token) tokens.push(token);
    }
  }
  return tokens;
}

function hasRedHerringTag(line: string): boolean {
  for (const match of line.matchAll(/\{tags:([^}]*)\}/g)) {
    const tags = (match[1] ?? '').split(',').map((t) => t.trim());
    if (tags.includes('red_herring')) return true;
  }
  return false;
}

/** Extracts mod flags, kind and cleaned text from one raw PoB modifier line. */
export function parseMod(rawLine: string): ItemModDto {
  const tokens = tagTokens(rawLine);
  let kind: ItemModKind | null = null;
  if (tokens.includes('prefix')) kind = 'prefix';
  else if (tokens.includes('suffix')) kind = 'suffix';
  const present = new Set(tokens);
  const flags = MOD_FLAG_ORDER.filter((flag) => present.has(flag));
  return { text: cleanMod(rawLine), kind, flags };
}

/**
 * Cleans a raw PoB modifier line: strips `{tags:…}`, `{prefix}`, `{suffix}`, `{fractured}`, `{range:…}`,
 * `{enchant}`, `{rune}` and similar tags and substitutes the rolled value into `(min-max)` ranges.
 *
 * Rolled value = `min + range * (max - min)`; `range` comes from `{range:…}` (first value of a
 * comma-separated list) and defaults to 0.5 (PoB's default affix quality).
 */
export function cleanMod(rawLine: string): string {
  const rangeTag = RANGE_TAG_RE.exec(rawLine)?.[1];
  const range = rangeTag !== undefined ? Number(rangeTag.split(',')[0]) : 0.5;
  const effectiveRange = Number.isFinite(range) ? range : 0.5;

  return rawLine
    .replace(TAG_RE, '')
    .replace(RANGE_VALUE_RE, (match, sign: string, minS: string, maxS: string) => {
      const min = Number(minS);
      const max = Number(maxS);
      let value = min + effectiveRange * (max - min);
      if (sign === '-') value = -value;
      const isInt = Number.isInteger(min) && Number.isInteger(max);
      const out = isInt ? String(Math.round(value)) : String(Math.round(value * 100) / 100);
      return sign === '+' && value > 0 ? `+${out}` : out;
    })
    .replace(VALUE_WITH_RANGE_RE, '$1')
    .trim();
}

/**
 * Parses the raw clipboard text of one item from a PoB2 XML `<Item>` element.
 */
export function parseItemText(rawText: string): ParsedItem {
  const lines = rawText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line !== '--------');

  const rarityIdx = lines.findIndex((line) => line.startsWith('Rarity:'));
  let rarity: ItemRarity = 'NORMAL';
  let cursor = 0;
  if (rarityIdx >= 0) {
    rarity = normalizeRarity(lines[rarityIdx]!.slice('Rarity:'.length));
    cursor = rarityIdx + 1;
  }

  // Header: rare/unique items have "name" + "base type"; magic/normal items have a single line.
  const expectedHeader = rarity === 'UNIQUE' || rarity === 'RARE' ? 2 : 1;
  const header: string[] = [];
  while (cursor < lines.length && header.length < expectedHeader) {
    const line = lines[cursor]!;
    if (isSpecLine(line) || FLAG_LINES.has(line)) break;
    header.push(line);
    cursor++;
  }

  let name: string;
  let baseType: string;
  if (rarity === 'UNIQUE' || rarity === 'RARE') {
    if (header.length >= 2) {
      name = header[0]!;
      baseType = header[1]!;
    } else if (header.length === 1 && isBaseName(header[0]!)) {
      name = 'Unidentified item';
      baseType = header[0]!;
    } else {
      name = header[0] ?? '';
      baseType = header[0] ? resolveMagicBaseType(header[0]) : '';
    }
  } else if (rarity === 'MAGIC') {
    name = header[0] ?? '';
    baseType = name ? resolveMagicBaseType(name) : '';
  } else {
    name = header[0] ?? '';
    baseType = name;
  }

  const rest = lines.slice(cursor);
  const implicitIdx = rest.findIndex((line) => line.startsWith('Implicits:'));
  const implicitCount =
    implicitIdx >= 0 ? (toNumber(rest[implicitIdx]!.slice('Implicits:'.length)) ?? 0) : 0;

  let itemLevel: number | null = null;
  let quality: number | null = null;
  let levelReq: number | null = null;
  const properties: ItemPropertyDto[] = [];
  const runes: string[] = [];
  const sockets: string[] = [];

  /** Handles a recognized item metadata/property line. Returns true when the line was consumed. */
  const handleMetaLine = (line: string): boolean => {
    if (line.startsWith('Item Level:')) {
      itemLevel = toNumber(line.slice('Item Level:'.length));
      return true;
    }
    if (line.startsWith('LevelReq:')) {
      levelReq = toNumber(line.slice('LevelReq:'.length));
      return true;
    }
    if (line.startsWith('Quality:')) {
      quality = toNumber(line.slice('Quality:'.length));
      return true;
    }
    if (line.startsWith('Sockets:')) {
      sockets.push(...line.slice('Sockets:'.length).trim().split(/\s+/).filter(Boolean));
      return true;
    }
    if (line.startsWith('Rune:')) {
      const rune = line.slice('Rune:'.length).trim();
      if (rune) runes.push(rune);
      return true;
    }
    if (/^Requires\b/.test(line)) {
      const match = /^Requires:?\s*Level\s+(\d+)/.exec(line);
      if (match && levelReq === null) levelReq = Number(match[1]);
      return true;
    }
    if (
      line.startsWith('Unique ID:') ||
      line.startsWith('Crafted') ||
      line.startsWith('Prefix:') ||
      line.startsWith('Suffix:') ||
      line.startsWith('Catalyst:') ||
      line.startsWith('CatalystQuality:') ||
      line.startsWith('Quality (') ||
      line.startsWith('Radius:') ||
      line.startsWith('Limited to:') ||
      line.startsWith('Implicits:') ||
      line.startsWith('Item Class:') ||
      line.startsWith('Base Type Id:') ||
      line.startsWith('Talisman Tier:') ||
      line.startsWith('Note:') ||
      line.startsWith('Requires Class:') ||
      line.startsWith('Version:') ||
      line.startsWith('Variant:') ||
      line.startsWith('Base Variant:') ||
      line.startsWith('Selected ') ||
      line.startsWith('Has Variants') ||
      line.startsWith('Has Alt Variant') ||
      line.startsWith('Allow Duplicate Variants') ||
      line.startsWith('League:') ||
      line.startsWith('Source:') ||
      line.startsWith('Upgrade:') ||
      line.startsWith('Unreleased:')
    ) {
      return true;
    }
    const propMatch = /^([A-Za-z][A-Za-z ()%]*):\s*(.*)$/.exec(line);
    if (propMatch && PROPERTY_KEYS.has(propMatch[1]!)) {
      const value = propMatch[2]!.trim();
      if (value) properties.push({ name: propMatch[1]!, value });
      return true;
    }
    return false;
  };

  const modLines: string[] = [];
  if (implicitIdx >= 0) {
    for (const line of rest.slice(0, implicitIdx)) handleMetaLine(line);
    for (const line of rest.slice(implicitIdx + 1)) {
      if (FLAG_LINES.has(line)) continue;
      modLines.push(line);
    }
  } else {
    for (const line of rest) {
      if (FLAG_LINES.has(line)) continue;
      if (!handleMetaLine(line)) modLines.push(line);
    }
  }

  const hasLine = (text: string): boolean => lines.includes(text);
  const corrupted = hasLine('Corrupted') || hasLine('Twice Corrupted');
  const twiceCorrupted = hasLine('Twice Corrupted');
  const mirrored = hasLine('Mirrored');
  const crafted = lines.some((line) => line === 'Crafted' || line.startsWith('Crafted:'));

  const implicits: string[] = [];
  const explicits: string[] = [];
  const grantsSkills: string[] = [];
  let implicitSeen = 0;

  for (const raw of modLines) {
    const isGrant = raw.startsWith(GRANTS_SKILL_PREFIX);
    const targetImplicit = implicitSeen < implicitCount;
    const targetList = targetImplicit ? implicits : explicits;
    const isContinuation =
      !raw.startsWith('{') && /^[a-z]/.test(raw) && targetList.length > 0 && !isGrant;

    if (isContinuation) {
      targetList[targetList.length - 1] += ` ${raw}`;
      continue;
    }

    if (targetImplicit) implicitSeen++;

    if (hasRedHerringTag(raw)) continue;

    if (isGrant) {
      const skill = raw.slice(GRANTS_SKILL_PREFIX.length).trim();
      if (skill) grantsSkills.push(skill);
      if (targetImplicit) implicits.push(raw);
      continue;
    }

    targetList.push(raw);
  }

  return {
    rarity,
    name,
    baseType,
    itemLevel,
    quality,
    levelReq,
    corrupted,
    twiceCorrupted,
    mirrored,
    crafted,
    properties,
    implicits: implicits.map(parseMod),
    explicits: explicits.map(parseMod),
    runes,
    sockets,
    grantsSkills,
    rawText: rawText.trim(),
  };
}

/** Parses every `<Item>` element of the XML (including jewels and items outside the active set). */
export function parseRawItems(itemsXml: PobItemsXml | undefined): ParsedItem[] {
  const items: ParsedItem[] = [];
  for (const item of itemsXml?.Item ?? []) {
    const text = item['#text'];
    if (typeof text === 'string' && text.trim()) items.push(parseItemText(text));
  }
  return items;
}

function findItemXml(itemsXml: PobItemsXml, itemId: number): PobItemXml | undefined {
  return (itemsXml.Item ?? []).find((item) => toNumber(item.id) === itemId);
}

/**
 * Active weapon set of the active `ItemSet` (`ItemSet weaponSet`, falling back to the
 * `<Items weaponSet>` attribute and then to set 1). Returned as a 1-based integer without
 * an upper bound so future `Weapon N Set 3+` slots keep working.
 */
export function parseWeaponSet(itemsXml: PobItemsXml | undefined): number {
  if (!itemsXml) return 1;
  const sets = itemsXml.ItemSet ?? [];
  const activeSet = sets.find((set) => set.id === itemsXml.activeItemSet) ?? sets[0];
  const raw = toNumber(activeSet?.weaponSet ?? itemsXml.weaponSet) ?? 1;
  const normalized = Math.trunc(raw);
  return normalized >= 1 ? normalized : 1;
}

/**
 * Item ids equipped in the active `ItemSet` for the active weapon set (deduplicated, in slot
 * order). Only item slots are filtered here: passive-tree jewel sockets are not part of an
 * `ItemSet` and are always active for every weapon set.
 */
export function activeEquippedItemIds(itemsXml: PobItemsXml | undefined): number[] {
  if (!itemsXml) return [];
  const sets = itemsXml.ItemSet ?? [];
  const activeSet = sets.find((set) => set.id === itemsXml.activeItemSet) ?? sets[0];
  if (!activeSet) return [];

  const weaponSet = parseWeaponSet(itemsXml);
  const ids: number[] = [];
  const seen = new Set<number>();
  for (const slot of activeSet.Slot ?? []) {
    const slotName = (slot.name ?? '').trim();
    if (!isKnownItemSlot(slotName)) continue;
    if (!isSlotActiveInWeaponSet(slotName, weaponSet)) continue;
    const itemId = toNumber(slot.itemId);
    if (itemId === null || itemId <= 0 || seen.has(itemId)) continue;
    seen.add(itemId);
    ids.push(itemId);
  }
  return ids;
}

/** Implicit and explicit mod lines of items equipped in the active `ItemSet` for the active weapon set. */
export function activeEquippedItemMods(itemsXml: PobItemsXml | undefined): string[] {
  if (!itemsXml) return [];
  const mods: string[] = [];
  for (const itemId of activeEquippedItemIds(itemsXml)) {
    const text = findItemXml(itemsXml, itemId)?.['#text'];
    if (typeof text !== 'string' || !text.trim()) continue;
    const parsed = parseItemText(text);
    mods.push(...parsed.implicits.map((mod) => mod.text), ...parsed.explicits.map((mod) => mod.text));
  }
  return mods;
}

function toItemDto(slot: string, parsed: ParsedItem): ItemDto {
  return {
    slot,
    rarity: parsed.rarity,
    name: parsed.name,
    baseType: parsed.baseType,
    itemLevel: parsed.itemLevel,
    quality: parsed.quality,
    levelReq: parsed.levelReq,
    corrupted: parsed.corrupted,
    twiceCorrupted: parsed.twiceCorrupted,
    mirrored: parsed.mirrored,
    crafted: parsed.crafted,
    properties: parsed.properties,
    implicits: parsed.implicits,
    explicits: parsed.explicits,
    runes: parsed.runes,
    sockets: parsed.sockets,
    grantsSkills: parsed.grantsSkills,
    iconUrl: null,
    rawText: parsed.rawText,
  };
}

/**
 * Builds the DTO items list: non-empty slots of the active `ItemSet`, in slot order.
 * `iconUrl` is left `null`; the IconResolver fills it in.
 */
export function parseItems(itemsXml: PobItemsXml | undefined): ItemDto[] {
  if (!itemsXml) return [];
  const sets = itemsXml.ItemSet ?? [];
  const activeSet =
    sets.find((set) => set.id === itemsXml.activeItemSet) ?? sets[0];
  if (!activeSet) return [];

  const result: ItemDto[] = [];
  const seenSlots = new Set<string>();

  for (const slot of activeSet.Slot ?? []) {
    const slotName = (slot.name ?? '').trim();
    if (!isKnownItemSlot(slotName) || seenSlots.has(slotName)) continue;
    const itemId = toNumber(slot.itemId);
    if (itemId === null || itemId <= 0) continue;
    const raw = findItemXml(itemsXml, itemId);
    const text = raw?.['#text'];
    if (typeof text !== 'string' || !text.trim()) continue;

    seenSlots.add(slotName);
    result.push(toItemDto(slotName, parseItemText(text)));
  }

  return result;
}

/**
 * Builds the DTO jewels list from the active spec's jewel sockets (`Jewel 1`… in socket order).
 * `iconUrl` is left `null`; the IconResolver fills it in.
 */
export function parseJewelItems(
  itemsXml: PobItemsXml | undefined,
  jewelSockets: readonly JewelSocketDto[],
): ItemDto[] {
  if (!itemsXml) return [];
  const itemsById = new Map<number, PobItemXml>();
  for (const item of itemsXml.Item ?? []) {
    const id = toNumber(item.id);
    if (id !== null) itemsById.set(id, item);
  }

  const result: ItemDto[] = [];
  for (const socket of jewelSockets) {
    const raw = itemsById.get(socket.itemId);
    const text = raw?.['#text'];
    if (typeof text !== 'string' || !text.trim()) continue;
    result.push(toItemDto(`Jewel ${result.length + 1}`, parseItemText(text)));
  }
  return result;
}
