import type {
  AttributeOverrideDto,
  JewelSocketDto,
  PassivesDto,
  PassiveNodeRefDto,
  TreeDataDto,
  TreeNodeDto,
  VariantOverrideDto,
  WeaponSetNodesDto,
} from '@poe2-twitch/shared';
import { parseIdList, toNumber } from './util.js';
import type { PobSpecXml, PobTreeXml } from './xml-types.js';

function findActiveSpec(treeXml: PobTreeXml | undefined): PobSpecXml | undefined {
  if (!treeXml) return undefined;
  const specs = treeXml.Spec ?? [];
  const active = toNumber(treeXml.activeSpec);
  if (active !== null && active >= 1) {
    const byIndex = specs[active - 1];
    if (byIndex) return byIndex;
  }
  return specs[0];
}

function nodeRef(node: TreeNodeDto, variant: VariantOverrideDto | undefined): PassiveNodeRefDto {
  const ref: PassiveNodeRefDto = {
    id: node.id,
    name: node.name,
    stats: variant ? variant.stats : node.stats,
  };
  if (node.ascendancyName) ref.ascendancyName = node.ascendancyName;
  return ref;
}

/** Tree version declared by the active spec (e.g. `1_0`), or `null` when absent. */
export function getActiveSpecTreeVersion(treeXml: PobTreeXml | undefined): string | null {
  const spec = findActiveSpec(treeXml);
  const version = spec?.treeVersion?.trim();
  return version ? version : null;
}

/**
 * Collects `<WeaponSetN nodes="…">` groups of the active spec. Jewel sockets are never
 * attributed to a weapon set: any passive-tree jewel socket is always active for all sets.
 */
function parseWeaponSetNodes(
  spec: PobSpecXml | undefined,
  tree: TreeDataDto,
): WeaponSetNodesDto[] {
  if (!spec) return [];
  const result: WeaponSetNodesDto[] = [];
  for (const [key, value] of Object.entries(spec)) {
    const match = /^WeaponSet(\d+)$/.exec(key);
    if (!match) continue;
    const weaponSet = Number(match[1]);
    if (!Number.isInteger(weaponSet) || weaponSet < 1) continue;
    const raw = value as { nodes?: string } | undefined;
    const nodeIds = parseIdList(raw?.nodes).filter((id) => {
      const node = tree.nodes[String(id)];
      return node !== undefined && !node.flags.includes('jewelSocket');
    });
    if (nodeIds.length > 0) result.push({ weaponSet, nodeIds });
  }
  return result.sort((a, b) => a.weaponSet - b.weaponSet);
}

export interface ParsePassivesResult {
  passives: PassivesDto;
  treeVersion: string | null;
}

/**
 * Parses passives of the active `<Spec>`: allocated nodes, attribute/variant overrides,
 * jewel sockets and the summary classification (keystones / ascendancy notables / notables / sockets).
 */
export function parsePassives(
  treeXml: PobTreeXml | undefined,
  tree: TreeDataDto,
  meta: { className: string; ascendancy: string },
): ParsePassivesResult {
  const spec = findActiveSpec(treeXml);
  const allocatedNodeIds = parseIdList(spec?.nodes);

  const overrides = spec?.Overrides;
  const variantOverrides: VariantOverrideDto[] = (overrides?.VariantOverride ?? [])
    .map((raw): VariantOverrideDto | null => {
      const nodeId = toNumber(raw.nodeId);
      const effectId = toNumber(raw.effectId);
      if (nodeId === null || effectId === null) return null;
      const node = tree.nodes[String(nodeId)];
      const option = (node?.options ?? []).find((o) => o.effectId === effectId);
      return {
        nodeId,
        effectId,
        name: option?.name ?? node?.name ?? `Node ${nodeId}`,
        stats: option?.stats ?? [],
      };
    })
    .filter((v): v is VariantOverrideDto => v !== null);

  const attributeOverride: AttributeOverrideDto = {
    strNodes: parseIdList(overrides?.AttributeOverride?.strNodes),
    dexNodes: parseIdList(overrides?.AttributeOverride?.dexNodes),
    intNodes: parseIdList(overrides?.AttributeOverride?.intNodes),
  };

  const jewelSockets: JewelSocketDto[] = (spec?.Sockets?.Socket ?? [])
    .map((raw): JewelSocketDto | null => {
      const nodeId = toNumber(raw.nodeId);
      const itemId = toNumber(raw.itemId);
      if (nodeId === null || itemId === null) return null;
      return { nodeId, itemId };
    })
    .filter((s): s is JewelSocketDto => s !== null);

  const variantByNode = new Map(variantOverrides.map((v) => [v.nodeId, v]));
  const allocated = allocatedNodeIds
    .map((id) => tree.nodes[String(id)])
    .filter((n): n is TreeNodeDto => n !== undefined);

  const weaponSetNodes = parseWeaponSetNodes(spec, tree);

  const keystones: PassiveNodeRefDto[] = [];
  const ascendancyNotables: PassiveNodeRefDto[] = [];
  const notables: PassiveNodeRefDto[] = [];
  const jewelSocketSummary: PassiveNodeRefDto[] = [];

  for (const node of allocated) {
    const ref = nodeRef(node, variantByNode.get(node.id));
    if (node.flags.includes('keystone')) keystones.push(ref);
    if (node.flags.includes('jewelSocket')) jewelSocketSummary.push(ref);
    if (node.flags.includes('notable')) {
      if (node.ascendancyName) ascendancyNotables.push(ref);
      else notables.push(ref);
    }
  }

  const classStartNodeId =
    allocated.find(
      (n) => n.flags.includes('classStart') && (n.classesStart ?? []).includes(meta.className),
    )?.id ?? null;

  const ascendStartNodeId =
    allocated.find(
      (n) => n.flags.includes('ascendancyStart') && n.ascendancyName === meta.ascendancy,
    )?.id ?? null;

  return {
    passives: {
      allocatedNodeIds,
      classStartNodeId,
      ascendStartNodeId,
      attributeOverride,
      variantOverrides,
      jewelSockets,
      weaponSetNodes,
      summary: {
        keystones,
        ascendancyNotables,
        notables,
        jewelSockets: jewelSocketSummary,
      },
    },
    treeVersion: getActiveSpecTreeVersion(treeXml),
  };
}
