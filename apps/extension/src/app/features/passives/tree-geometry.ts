import type {
  PassivesDto,
  TreeDataDto,
  TreeEdgeDto,
  TreeNodeDto,
  TreeNodeFlag,
} from '@poe2-twitch/shared';

export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface EdgeBase {
  a: number;
  b: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  allocated: boolean;
  /** 1-based weapon set of the endpoint(s) this edge belongs to, or `null` when unrestricted. */
  weaponSet: number | null;
  bounds: Bounds;
}

export type EdgeShape =
  | (EdgeBase & { kind: 'line' })
  | (EdgeBase & { kind: 'arc'; cx: number; cy: number; r: number });

export interface RenderNode {
  node: TreeNodeDto;
  x: number;
  y: number;
  radius: number;
  allocated: boolean;
  /** 1-based weapon set this node is restricted to, or `null` for nodes active in all sets. */
  weaponSet: number | null;
}

export interface TreeScene {
  edges: EdgeShape[];
  nodes: RenderNode[];
  allocatedBounds: Bounds | null;
}

export interface ViewTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

const INT_MAX = 2147483647;
export const TAU = Math.PI * 2;

export function hasFlag(node: TreeNodeDto, flag: TreeNodeFlag): boolean {
  return node.flags.includes(flag);
}

/** Visual radius in world units, loosely following PoB's `GetNodeTargetSize`. */
export function nodeRadius(node: TreeNodeDto): number {
  const flags = node.flags;
  if (flags.includes('classStart')) return 30;
  if (flags.includes('ascendancyStart')) return 25;
  if (flags.includes('keystone')) return 41;
  if (flags.includes('jewelSocket')) return 38;
  if (flags.includes('notable')) return 27;
  if (flags.includes('multipleChoiceVariant') || flags.includes('multipleChoice')) return 24;
  if (flags.includes('attribute')) return 21;
  // `onlyImage` nodes are decorative mastery medallions; they are not interactive nodes.
  if (flags.includes('onlyImage')) return 0;
  return 19;
}

/**
 * Computes edge geometry using the same rules as PoB's `PassiveTreeClass:BuildConnector`:
 * - an edge with a connection orbit and a matching radius becomes an arc when the nodes are closer than 2r;
 * - nodes on the same orbit of the same group connected with orbit 0 arc around the group centre;
 * - everything else is a straight line.
 * Edges PoB skips (only-image nodes, class starts, cross-ascendancy) are filtered out.
 */
export function buildScene(tree: TreeDataDto, passives: PassivesDto): TreeScene {
  const allocated = new Set(passives.allocatedNodeIds);
  const nodesById = new Map<number, TreeNodeDto>();
  for (const node of Object.values(tree.nodes)) {
    nodesById.set(node.id, node);
  }

  const weaponSetByNode = new Map<number, number>();
  for (const group of passives.weaponSetNodes ?? []) {
    for (const nodeId of group.nodeIds) {
      // Jewel sockets are always active for every weapon set, even if a build lists them.
      if (nodesById.get(nodeId)?.flags.includes('jewelSocket')) continue;
      if (!weaponSetByNode.has(nodeId)) weaponSetByNode.set(nodeId, group.weaponSet);
    }
  }

  const { orbitRadii } = tree.constants;
  const edges: EdgeShape[] = [];

  for (const [a, b, orbit] of tree.edges as TreeEdgeDto[]) {
    const n1 = nodesById.get(a);
    const n2 = nodesById.get(b);
    if (!n1 || !n2) continue;
    if (hasFlag(n1, 'onlyImage') || hasFlag(n2, 'onlyImage')) continue;
    if (hasFlag(n1, 'classStart') || hasFlag(n2, 'classStart')) continue;
    if ((n1.ascendancyName ?? null) !== (n2.ascendancyName ?? null)) continue;

    const allocatedEdge = allocated.has(a) && allocated.has(b);
    const wsA = weaponSetByNode.get(a) ?? null;
    const wsB = weaponSetByNode.get(b) ?? null;
    // An edge leading to a weapon-set node inherits that set's colour; an edge between two
    // different sets stays neutral.
    const edgeWeaponSet = wsA !== null && wsB !== null ? (wsA === wsB ? wsA : null) : (wsA ?? wsB);
    const base = {
      a,
      b,
      x1: n1.x,
      y1: n1.y,
      x2: n2.x,
      y2: n2.y,
      allocated: allocatedEdge,
      weaponSet: edgeWeaponSet,
      bounds: {
        minX: Math.min(n1.x, n2.x),
        maxX: Math.max(n1.x, n2.x),
        minY: Math.min(n1.y, n2.y),
        maxY: Math.max(n1.y, n2.y),
      },
    };

    if (orbit !== 0 && orbit !== INT_MAX) {
      const r = orbitRadii[Math.abs(orbit)];
      const dx = n2.x - n1.x;
      const dy = n2.y - n1.y;
      const dist = Math.hypot(dx, dy);
      if (r !== undefined && r > 0 && dist > 0 && dist < r * 2) {
        const perp = Math.sqrt(r * r - (dist * dist) / 4) * (orbit > 0 ? 1 : -1);
        const cx = n1.x + dx / 2 + perp * (dy / dist);
        const cy = n1.y + dy / 2 - perp * (dx / dist);
        edges.push({
          kind: 'arc',
          ...base,
          cx,
          cy,
          r,
          bounds: {
            minX: Math.min(base.bounds.minX, cx - r),
            maxX: Math.max(base.bounds.maxX, cx + r),
            minY: Math.min(base.bounds.minY, cy - r),
            maxY: Math.max(base.bounds.maxY, cy + r),
          },
        });
        continue;
      }
    } else if (orbit === 0 && n1.group === n2.group && n1.orbit === n2.orbit && n1.orbit > 0) {
      const group = tree.groups[String(n1.group)];
      const r = orbitRadii[n1.orbit];
      if (group && r !== undefined && r > 0) {
        edges.push({
          kind: 'arc',
          ...base,
          cx: group.x,
          cy: group.y,
          r,
          bounds: {
            minX: Math.min(base.bounds.minX, group.x - r),
            maxX: Math.max(base.bounds.maxX, group.x + r),
            minY: Math.min(base.bounds.minY, group.y - r),
            maxY: Math.max(base.bounds.maxY, group.y + r),
          },
        });
        continue;
      }
    }

    edges.push({ kind: 'line', ...base });
  }

  const nodes: RenderNode[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const node of nodesById.values()) {
    const radius = nodeRadius(node);
    if (radius <= 0) continue;
    const isAllocated = allocated.has(node.id);
    nodes.push({
      node,
      x: node.x,
      y: node.y,
      radius,
      allocated: isAllocated,
      weaponSet: weaponSetByNode.get(node.id) ?? null,
    });
    if (isAllocated) {
      if (node.x < minX) minX = node.x;
      if (node.x > maxX) maxX = node.x;
      if (node.y < minY) minY = node.y;
      if (node.y > maxY) maxY = node.y;
    }
  }

  const allocatedBounds = minX === Infinity ? null : { minX, maxX, minY, maxY };

  return { edges, nodes, allocatedBounds };
}

export function fitTransform(
  bounds: Bounds,
  viewWidth: number,
  viewHeight: number,
  padding: number,
): ViewTransform {
  const width = Math.max(1, bounds.maxX - bounds.minX);
  const height = Math.max(1, bounds.maxY - bounds.minY);
  const usableW = Math.max(1, viewWidth - padding * 2);
  const usableH = Math.max(1, viewHeight - padding * 2);
  const scale = Math.min(usableW / width, usableH / height);
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;
  return {
    scale,
    offsetX: viewWidth / 2 - centerX * scale,
    offsetY: viewHeight / 2 - centerY * scale,
  };
}

export function expandBounds(bounds: Bounds, margin: number): Bounds {
  return {
    minX: bounds.minX - margin,
    maxX: bounds.maxX + margin,
    minY: bounds.minY - margin,
    maxY: bounds.maxY + margin,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Adds the screen-space path for an edge. For arcs, the minor arc between the two endpoints
 * is drawn around the edge's circle centre (PoB never renders arcs wider than 180°).
 */
export function traceEdge(
  ctx: CanvasRenderingContext2D,
  edge: EdgeShape,
  view: ViewTransform,
): void {
  const x1 = edge.x1 * view.scale + view.offsetX;
  const y1 = edge.y1 * view.scale + view.offsetY;
  const x2 = edge.x2 * view.scale + view.offsetX;
  const y2 = edge.y2 * view.scale + view.offsetY;
  if (edge.kind === 'line') {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    return;
  }
  const cx = edge.cx * view.scale + view.offsetX;
  const cy = edge.cy * view.scale + view.offsetY;
  const r = edge.r * view.scale;
  const a1 = Math.atan2(y1 - cy, x1 - cx);
  const a2 = Math.atan2(y2 - cy, x2 - cx);
  let delta = a2 - a1;
  while (delta > Math.PI) delta -= TAU;
  while (delta < -Math.PI) delta += TAU;
  ctx.moveTo(x1, y1);
  ctx.arc(cx, cy, r, a1, a1 + delta, delta < 0);
}
