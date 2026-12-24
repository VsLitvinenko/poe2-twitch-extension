#!/usr/bin/env node
/**
 * Builds the item base-name list used to resolve the base type of magic items
 * (PoB clipboard text for MAGIC items contains only the full affixed name, e.g.
 * "Emperor's Lumbering Talisman of the Virtuoso").
 *
 * Usage:
 *   node scripts/build-item-bases.mjs
 *
 * Downloads `src/Data/Bases/*.lua` from PathOfBuildingCommunity/PathOfBuilding-PoE2 (branch dev),
 * extracts every `name = "..."` entry and writes `data/item-bases.json`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const POB_BRANCH = 'dev';
const POB_BASES_URL = (file) =>
  `https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/${POB_BRANCH}/src/Data/Bases/${file}.lua`;

const BASE_FILES = [
  'amulet',
  'axe',
  'belt',
  'body',
  'boots',
  'bow',
  'buckler',
  'claw',
  'coin',
  'crestshield',
  'crossbow',
  'dagger',
  'fishing',
  'flail',
  'flask',
  'focus',
  'gloves',
  'helmet',
  'incursionlimb',
  'jewel',
  'mace',
  'quarterstaff',
  'quiver',
  'ring',
  'sceptre',
  'spear',
  'staff',
  'sword',
  'talisman',
  'targe',
  'towershield',
  'traptool',
  'wand',
];

const names = new Set();

for (const file of BASE_FILES) {
  const res = await fetch(POB_BASES_URL(file));
  if (!res.ok) {
    throw new Error(`Failed to download bases/${file}.lua: HTTP ${res.status}`);
  }
  const text = await res.text();
  for (const match of text.matchAll(/^\s*name = "([^"]+)",/gm)) {
    names.add(match[1]);
  }
}

const sorted = [...names].sort((a, b) => a.localeCompare(b));
const out = path.join(repoRoot, 'data', 'item-bases.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(sorted));
console.log(`Item bases: ${sorted.length} names, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
console.log(`  wrote ${path.relative(repoRoot, out)}`);
