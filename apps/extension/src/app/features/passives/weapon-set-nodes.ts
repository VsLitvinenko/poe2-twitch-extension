import type { PassivesDto, TreeDataDto } from '@poe2-twitch/shared';

/**
 * Maps node id → 1-based weapon set for nodes restricted to a weapon set.
 * Jewel sockets are always active for every weapon set and are skipped.
 */
export function buildWeaponSetByNode(
  passives: PassivesDto,
  tree: TreeDataDto,
): Map<number, number> {
  const weaponSetByNode = new Map<number, number>();
  for (const group of passives.weaponSetNodes ?? []) {
    for (const nodeId of group.nodeIds) {
      if (tree.nodes[String(nodeId)]?.flags.includes('jewelSocket')) continue;
      if (!weaponSetByNode.has(nodeId)) weaponSetByNode.set(nodeId, group.weaponSet);
    }
  }
  return weaponSetByNode;
}
