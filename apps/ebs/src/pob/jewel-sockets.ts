import type { JewelSocketDto, TreeDataDto } from '@poe2-twitch/shared';
import { ITEM_SLOTS } from '@poe2-twitch/shared';
import { parseItemText, parseWeaponSet, type ParsedItem } from './items.js';
import { toNumber } from './util.js';
import type { PobItemXml, PobItemsXml } from './xml-types.js';

const SUPPORTED_SLOT_SET = new Set<string>(ITEM_SLOTS);

/** PoB `PassiveSpec.ResolveGrantedPassiveNodes` order for `SinisterJewelSockets` (Voices). */
const VOICES_SINISTER_SOCKET_ALIASES = [
  'voices_jewel_slot1',
  'voices_jewel_slot2',
  'voices_jewel_slot3__',
  'voices_jewel_slot4',
  'voices_jewel_slot5',
] as const;

const SINISTER_ALLOCATE_RE = /^Allocates\s+(\d+)\s+Sinister Jewel sockets?$/i;
const ALLOCATE_RE = /^Allocates\s+(.+)$/i;

const MAX_GRANTED_PASSIVE_PASSES = 8;

function normalizePassiveName(name: string): string {
  return name.trim().toLowerCase();
}

function isSlotActiveForWeaponSet(slotName: string, weaponSet: 1 | 2): boolean {
  if (slotName === 'Weapon 1 Swap' || slotName === 'Weapon 2 Swap') return weaponSet === 2;
  if (slotName === 'Weapon 1' || slotName === 'Weapon 2') return weaponSet === 1;
  return true;
}

/** Item ids equipped in the active `ItemSet` (weapon-set slots follow the active weapon set). */
function activeEquippedItemIds(itemsXml: PobItemsXml | undefined): number[] {
  if (!itemsXml) return [];
  const sets = itemsXml.ItemSet ?? [];
  const activeSet = sets.find((set) => set.id === itemsXml.activeItemSet) ?? sets[0];
  if (!activeSet) return [];

  const weaponSet = parseWeaponSet(itemsXml);
  const ids: number[] = [];
  const seen = new Set<number>();
  for (const slot of activeSet.Slot ?? []) {
    const slotName = (slot.name ?? '').trim();
    if (!SUPPORTED_SLOT_SET.has(slotName)) continue;
    if (!isSlotActiveForWeaponSet(slotName, weaponSet)) continue;
    const itemId = toNumber(slot.itemId);
    if (itemId === null || itemId <= 0 || seen.has(itemId)) continue;
    seen.add(itemId);
    ids.push(itemId);
  }
  return ids;
}

function buildTreeIndexes(tree: TreeDataDto): {
  aliasToNodeId: Map<string, number>;
  socketByName: Map<string, number>;
} {
  const aliasToNodeId = new Map<string, number>();
  const socketByName = new Map<string, number>();
  const ambiguousSocketNames = new Set<string>();

  for (const node of Object.values(tree.nodes)) {
    if (node.flags.includes('sinister') && node.aliasPassiveSocket) {
      aliasToNodeId.set(node.aliasPassiveSocket, node.id);
    }
    if (node.flags.includes('jewelSocket')) {
      const key = normalizePassiveName(node.name);
      if (ambiguousSocketNames.has(key)) continue;
      const existing = socketByName.get(key);
      if (existing !== undefined && existing !== node.id) {
        socketByName.delete(key);
        ambiguousSocketNames.add(key);
      } else {
        socketByName.set(key, node.id);
      }
    }
  }

  return { aliasToNodeId, socketByName };
}

/**
 * Filters the active spec's `<Socket>` entries down to effectively allocated jewel sockets:
 * sockets from `Spec.nodes` plus sockets granted by equipped items (`Allocates …` mods, e.g.
 * `Allocates 2 Sinister Jewel sockets` on Voices or `Allocates Zarokh's Gift` on an amulet).
 *
 * Mirrors PoB's `PassiveSpec:CollectGrantedPassiveNodesFromItems` / `ResolveGrantedPassiveNodes`
 * for socket nodes, including the iterative pass over jewels in sockets granted by items.
 */
export function resolveAllocatedJewelSockets(
  tree: TreeDataDto,
  jewelSockets: readonly JewelSocketDto[],
  allocatedNodeIds: readonly number[],
  itemsXml: PobItemsXml | undefined,
): JewelSocketDto[] {
  const effectiveAllocated = new Set(allocatedNodeIds);
  const { aliasToNodeId, socketByName } = buildTreeIndexes(tree);
  const equippedItemIds = activeEquippedItemIds(itemsXml);

  const itemsById = new Map<number, PobItemXml>();
  for (const item of itemsXml?.Item ?? []) {
    const id = toNumber(item.id);
    if (id !== null) itemsById.set(id, item);
  }
  const parsedCache = new Map<number, ParsedItem | null>();
  const parsedItem = (itemId: number): ParsedItem | null => {
    const cached = parsedCache.get(itemId);
    if (cached !== undefined) return cached;
    const text = itemsById.get(itemId)?.['#text'];
    const parsed = typeof text === 'string' && text.trim() ? parseItemText(text) : null;
    parsedCache.set(itemId, parsed);
    return parsed;
  };

  for (let pass = 0; pass < MAX_GRANTED_PASSIVE_PASSES; pass++) {
    const grantedSocketIds = new Set<number>();
    const itemIds = [...equippedItemIds];
    for (const socket of jewelSockets) {
      if (socket.itemId > 0 && effectiveAllocated.has(socket.nodeId)) {
        itemIds.push(socket.itemId);
      }
    }

    for (const itemId of itemIds) {
      const item = parsedItem(itemId);
      if (!item) continue;
      for (const mod of [...item.implicits, ...item.explicits]) {
        const sinister = SINISTER_ALLOCATE_RE.exec(mod);
        if (sinister) {
          const count = Number(sinister[1]);
          const limit = Math.min(count, VOICES_SINISTER_SOCKET_ALIASES.length);
          for (let i = 0; i < limit; i++) {
            const alias = VOICES_SINISTER_SOCKET_ALIASES[i]!;
            const nodeId = aliasToNodeId.get(alias);
            if (nodeId !== undefined) grantedSocketIds.add(nodeId);
          }
          continue;
        }
        const allocate = ALLOCATE_RE.exec(mod);
        if (allocate) {
          const nodeId = socketByName.get(normalizePassiveName(allocate[1]!));
          if (nodeId !== undefined) grantedSocketIds.add(nodeId);
        }
      }
    }

    let changed = false;
    for (const nodeId of grantedSocketIds) {
      if (!effectiveAllocated.has(nodeId)) {
        effectiveAllocated.add(nodeId);
        changed = true;
      }
    }
    if (!changed) break;
  }

  return jewelSockets.filter((socket) => effectiveAllocated.has(socket.nodeId));
}
