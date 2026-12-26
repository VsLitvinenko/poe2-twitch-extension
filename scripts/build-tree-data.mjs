#!/usr/bin/env node
/**
 * Builds the slim passive tree data asset from Path of Building PoE2 tree.json.
 *
 * Usage:
 *   node scripts/build-tree-data.mjs [version]
 *
 * Downloads src/TreeData/<version>/tree.json from PathOfBuildingCommunity/PathOfBuilding-PoE2 (branch dev),
 * computes node coordinates the same way PoB does, strips artwork/background data and writes:
 *   data/tree/<version>.json
 *   apps/extension/public/tree/<version>.json  (served as a static asset for mock mode)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const POB_BRANCH = 'dev';
const POB_TREE_URL = (version) =>
  `https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/${POB_BRANCH}/src/TreeData/${version}/tree.json`;

const version = process.argv[2] ?? '1_0';

async function downloadTree(ver) {
  const res = await fetch(POB_TREE_URL(ver));
  if (!res.ok) {
    throw new Error(`Failed to download tree.json for version ${ver}: HTTP ${res.status}`);
  }
  return res.json();
}

const FLAG_MAP = [
  ['isKeystone', 'keystone'],
  ['isNotable', 'notable'],
  ['isJewelSocket', 'jewelSocket'],
  ['isAttribute', 'attribute'],
  ['isAscendancyStart', 'ascendancyStart'],
  ['isMultipleChoice', 'multipleChoice'],
  ['isMultipleChoiceVariant', 'multipleChoiceVariant'],
  ['isSwitchable', 'switchable'],
  ['isOnlyImage', 'onlyImage'],
  ['isFreeAllocate', 'freeAllocate'],
  ['sinister', 'sinister'],
];

function normalizeOptions(rawOptions) {
  if (!rawOptions) return undefined;
  const list = [];
  if (Array.isArray(rawOptions)) {
    for (const opt of rawOptions) {
      if (!opt || typeof opt !== 'object') continue;
      list.push({
        id: typeof opt.id === 'number' ? opt.id : 0,
        ...(typeof opt.effectId === 'number' ? { effectId: opt.effectId } : {}),
        name: typeof opt.name === 'string' ? opt.name : '',
        stats: Array.isArray(opt.stats) ? opt.stats.filter((s) => typeof s === 'string') : [],
        ...(typeof opt.icon === 'string' ? { icon: opt.icon } : {}),
      });
    }
  } else if (typeof rawOptions === 'object') {
    for (const [key, opt] of Object.entries(rawOptions)) {
      if (!opt || typeof opt !== 'object') continue;
      list.push({
        id: typeof opt.id === 'number' ? opt.id : 0,
        ...(typeof opt.effectId === 'number' ? { effectId: opt.effectId } : {}),
        key,
        name: typeof opt.name === 'string' ? opt.name : key,
        stats: Array.isArray(opt.stats) ? opt.stats.filter((s) => typeof s === 'string') : [],
        ...(typeof opt.icon === 'string' ? { icon: opt.icon } : {}),
      });
    }
  }
  return list.length ? list : undefined;
}

function buildTree(raw, ver) {
  const { orbitRadii, orbitAnglesByOrbit } = raw.constants;

  const nodes = {};
  const usedGroups = new Set();
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [idStr, n] of Object.entries(raw.nodes)) {
    // In tree.json `node.group` is a 1-based index into the `groups` array (PoB Lua convention).
    const group = raw.groups[n.group - 1];
    if (!group) continue;
    const angles = orbitAnglesByOrbit[n.orbit];
    const angle = angles?.[n.orbitIndex];
    const radius = orbitRadii[n.orbit];
    if (angle === undefined || radius === undefined) continue;

    const x = group.x + Math.sin(angle) * radius;
    const y = group.y - Math.cos(angle) * radius;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    usedGroups.add(n.group);

    const flags = [];
    for (const [prop, flag] of FLAG_MAP) {
      if (n[prop]) flags.push(flag);
    }
    if (Array.isArray(n.classesStart) && n.classesStart.length) flags.unshift('classStart');

    const node = {
      id: Number(idStr),
      name: n.name ?? '',
      stats: Array.isArray(n.stats) ? n.stats.filter((s) => typeof s === 'string') : [],
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      group: n.group,
      orbit: n.orbit,
      flags,
    };
    if (n.ascendancyName) node.ascendancyName = n.ascendancyName;
    if (Array.isArray(n.classesStart) && n.classesStart.length) node.classesStart = n.classesStart;
    if (n.aliasPassiveSocket) node.aliasPassiveSocket = n.aliasPassiveSocket;
    if (n.icon) node.icon = n.icon;
    const options = normalizeOptions(n.options);
    if (options) node.options = options;

    nodes[idStr] = node;
  }

  // Unique undirected edges. In PoB's tree.json a connection is stored once, on the owning node,
  // and the sign of `orbit` encodes which side of the chord the arc bends towards relative to
  // the owner -> target direction. We normalize endpoints to [min, max], so when the owner is
  // the higher id we must flip the sign to keep the same bend direction.
  const INT_MAX = 2147483647;
  const edges = [];
  const seen = new Set();
  for (const [idStr, n] of Object.entries(raw.nodes)) {
    const from = Number(idStr);
    if (!nodes[idStr]) continue;
    for (const c of n.connections ?? []) {
      if (c.id === from || !nodes[c.id]) continue;
      const a = Math.min(from, c.id);
      const b = Math.max(from, c.id);
      const key = `${a}:${b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let orbit = c.orbit ?? 0;
      if (from !== a && orbit !== 0 && Math.abs(orbit) !== INT_MAX) {
        orbit = -orbit;
      }
      edges.push([a, b, orbit]);
    }
  }

  const groups = {};
  for (const gid of usedGroups) {
    const g = raw.groups[gid - 1];
    groups[gid] = {
      x: Math.round(g.x * 100) / 100,
      y: Math.round(g.y * 100) / 100,
    };
  }

  const classes = (raw.classes ?? []).map((c) => ({
    name: c.name,
    ascendancies: (c.ascendancies ?? []).map((a) => ({ name: a.name, id: a.id })),
  }));

  return {
    version: ver,
    bounds: {
      minX: Math.round(minX * 100) / 100,
      maxX: Math.round(maxX * 100) / 100,
      minY: Math.round(minY * 100) / 100,
      maxY: Math.round(maxY * 100) / 100,
    },
    constants: { orbitRadii, orbitAnglesByOrbit },
    classes,
    groups,
    nodes,
    edges,
  };
}

const raw = await downloadTree(version);
const tree = buildTree(raw, version);

const json = JSON.stringify(tree);
const outputs = [
  path.join(repoRoot, 'data', 'tree', `${version}.json`),
  path.join(repoRoot, 'apps', 'extension', 'public', 'tree', `${version}.json`),
];

for (const out of outputs) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, json);
}

console.log(
  `Tree ${version}: ${Object.keys(tree.nodes).length} nodes, ${tree.edges.length} edges, ` +
    `${Object.keys(tree.groups).length} groups, ${(json.length / 1024).toFixed(0)} KB`,
);
for (const out of outputs) {
  console.log(`  wrote ${path.relative(repoRoot, out)}`);
}
