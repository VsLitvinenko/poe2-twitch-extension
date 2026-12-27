import type { BuildDto, BuildMetaDto, ImportBuildRequest, ItemDto } from '@poe2-twitch/shared';
import { ERROR_CODES } from '@poe2-twitch/shared';
import {
  characterIconKey,
  gemIconKey,
  itemIconKey,
  type IconRequest,
  type IconResolver,
} from '../icons/icon-resolver.js';
import { decodePobCode } from './decode.js';
import { PobError } from './errors.js';
import { parseItems, parseJewelItems, parseWeaponSet, activeEquippedItemMods } from './items.js';
import { resolveAllocatedJewelSockets } from './jewel-sockets.js';
import { getActiveSpecTreeVersion, parsePassives } from './passives.js';
import { resolveMainSkillName, parseSkillGroups } from './skills.js';
import { parseStats } from './stats.js';
import { loadTreeData } from './tree-data.js';
import { toNumber } from './util.js';
import { resolveWeaponSetCount } from './weapon-sets.js';
import { parsePobXml } from './xml.js';

export interface ParseBuildOptions {
  /** Icon resolver used to fill `iconUrl` fields. When omitted, icons stay `null`. */
  icons?: IconResolver;
}

/** Builds icon requests for all items, gems and the character portrait of a parsed build. */
export function collectIconRequests(build: BuildDto): IconRequest[] {
  const requests: IconRequest[] = [];
  const seen = new Set<string>();

  const { className, ascendancy } = build.meta;
  if (className.trim() || ascendancy.trim()) {
    requests.push({
      key: characterIconKey(className, ascendancy),
      kind: 'character',
      className,
      ascendancy,
    });
  }

  for (const item of allBuildItems(build)) {
    const keyName = itemIconKeyName(item);
    if (!keyName) continue;
    const key = itemIconKey(keyName);
    if (seen.has(key)) continue;
    seen.add(key);
    const queries =
      item.rarity === 'UNIQUE'
        ? uniqueQueries([
            item.name,
            ...(item.baseType && item.baseType !== item.name
              ? itemBaseIconQueries(item.baseType)
              : []),
          ])
        : itemBaseIconQueries(item.baseType);
    requests.push({ key, kind: 'item', queries });
  }

  for (const group of build.skillGroups) {
    for (const gem of group.gems) {
      if (!gem.name) continue;
      const key = gemIconKey(gem.name);
      if (seen.has(key)) continue;
      seen.add(key);
      requests.push({ key, kind: 'gem', queries: [gem.name] });
    }
  }

  return requests;
}

/** Items and socketed jewels share the same icon resolution rules. */
function allBuildItems(build: BuildDto): ItemDto[] {
  return [...build.items, ...build.jewels];
}

/** Unique items resolve by name, everything else by the ordinary (unprefixed) base type. */
function itemIconKeyName(item: ItemDto): string {
  return item.rarity === 'UNIQUE' ? item.name : stripRunicBasePrefix(item.baseType);
}

/** PoB runic base variants (`Runeforged ...`, `Runemastered ...`) use the ordinary base icon. */
const RUNIC_BASE_PREFIX_RE = /^(?:Runeforged|Runemastered)\s+/i;

/** Removes a leading runic base prefix, keeping the name intact when there is no valid remainder. */
function stripRunicBasePrefix(name: string): string {
  const trimmed = name.trim();
  const stripped = trimmed.replace(RUNIC_BASE_PREFIX_RE, '').trim();
  return stripped || trimmed;
}

/** Candidate wiki/poe2db pages for a base: the ordinary base first, then the runic-prefixed base. */
function itemBaseIconQueries(baseType: string): string[] {
  const base = baseType.trim();
  if (!base) return [];
  const normalized = stripRunicBasePrefix(base);
  return normalized === base ? [base] : [normalized, base];
}

/** Trims and drops empty/duplicate candidate page names while preserving priority order. */
function uniqueQueries(names: readonly string[]): string[] {
  return [...new Set(names.map((name) => name.trim()).filter(Boolean))];
}

/** Fills `iconUrl` of items, gems and the character portrait from resolved icon URLs (mutates the build). */
export function applyIcons(build: BuildDto, icons: ReadonlyMap<string, string | null>): void {
  const { className, ascendancy } = build.meta;
  build.meta.iconUrl =
    className.trim() || ascendancy.trim()
      ? (icons.get(characterIconKey(className, ascendancy)) ?? null)
      : null;
  for (const item of allBuildItems(build)) {
    const keyName = itemIconKeyName(item);
    item.iconUrl = keyName ? (icons.get(itemIconKey(keyName)) ?? null) : null;
  }
  for (const group of build.skillGroups) {
    for (const gem of group.gems) {
      gem.iconUrl = gem.name ? (icons.get(gemIconKey(gem.name)) ?? null) : null;
    }
  }
}

/**
 * Parses a raw PoB2 export code into a `BuildDto` (stateless).
 * Throws `PobError` with codes: `INVALID_POB_CODE`, `POB_TOO_LARGE`, `UNSUPPORTED_TREE_VERSION`.
 */
export async function parseBuild(
  request: ImportBuildRequest,
  options: ParseBuildOptions = {},
): Promise<BuildDto> {
  const xml = decodePobCode(request.code);
  const root = parsePobXml(xml);
  const buildXml = root.Build;
  if (!buildXml) {
    throw new PobError(ERROR_CODES.INVALID_POB_CODE, 'PoB XML has no <Build> element.');
  }

  const treeVersion = getActiveSpecTreeVersion(root.Tree);
  if (!treeVersion) {
    throw new PobError(
      ERROR_CODES.UNSUPPORTED_TREE_VERSION,
      'PoB build has no passive tree version in its active spec.',
    );
  }
  const tree = loadTreeData(treeVersion);
  if (!tree) {
    throw new PobError(
      ERROR_CODES.UNSUPPORTED_TREE_VERSION,
      `Passive tree version "${treeVersion}" is not supported.`,
    );
  }

  const className = (buildXml.className ?? '').trim();
  const ascendancy = (buildXml.ascendClassName ?? '').trim();
  const level = toNumber(buildXml.level) ?? 0;
  const mainSkillGroup = toNumber(buildXml.mainSocketGroup);

  const { passives } = parsePassives(root.Tree, tree, { className, ascendancy });
  const usedJewelSockets = resolveAllocatedJewelSockets(
    tree,
    passives.jewelSockets,
    passives.allocatedNodeIds,
    root.Items,
  );
  const items = parseItems(root.Items);
  const jewels = parseJewelItems(root.Items, usedJewelSockets);
  const weaponSet = parseWeaponSet(root.Items);

  const variantByNode = new Map(passives.variantOverrides.map((v) => [v.nodeId, v]));
  const allocatedNodeStats = passives.allocatedNodeIds.flatMap((id) => {
    const node = tree.nodes[String(id)];
    if (!node) return [];
    return variantByNode.get(id)?.stats ?? node.stats;
  });
  const jewelMods = jewels.flatMap((jewel) => [
    ...jewel.implicits.map((mod) => mod.text),
    ...jewel.explicits.map((mod) => mod.text),
  ]);
  const weaponSetCount = resolveWeaponSetCount({
    activeWeaponSet: weaponSet,
    allocatedNodeStats,
    equippedItemMods: [...activeEquippedItemMods(root.Items), ...jewelMods],
    weaponSetNodes: passives.weaponSetNodes,
    filledSlotNames: items.map((item) => item.slot),
  });

  const skillGroups = parseSkillGroups(root.Skills, buildXml.mainSocketGroup, weaponSetCount);
  const mainSkillName = resolveMainSkillName(skillGroups, buildXml.mainSocketGroup);

  const meta: BuildMetaDto = {
    className,
    ascendancy,
    level,
    mainSkillGroup: mainSkillGroup !== null && mainSkillGroup >= 1 ? mainSkillGroup : null,
    mainSkillName,
    treeVersion,
    // Filled by `applyIcons` when an icon resolver is provided; stays null otherwise.
    iconUrl: null,
  };
  const characterName = request.characterName?.trim();
  if (characterName) meta.characterName = characterName;

  const build: BuildDto = {
    meta,
    stats: parseStats(buildXml),
    items,
    jewels,
    weaponSet,
    weaponSetCount,
    skillGroups,
    passives,
  };

  if (options.icons) {
    const requests = collectIconRequests(build);
    const icons = await options.icons.resolveAll(requests);
    applyIcons(build, icons);
  }

  return build;
}
