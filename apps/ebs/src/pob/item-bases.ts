import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../paths.js';

let baseNames: readonly string[] | null = null;
let baseNamesByLength: readonly string[] | null = null;

function loadBaseNames(): readonly string[] {
  if (baseNames) return baseNames;
  const file = path.join(REPO_ROOT, 'data', 'item-bases.json');
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
    baseNames = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    baseNames = [];
  }
  return baseNames;
}

function getBaseNamesByLength(): readonly string[] {
  if (!baseNamesByLength) {
    baseNamesByLength = [...loadBaseNames()].sort((a, b) => b.length - a.length);
  }
  return baseNamesByLength;
}

/** True when `name` is a known item base type (from PoB `Data/Bases/*.lua`). */
export function isBaseName(name: string): boolean {
  return loadBaseNames().includes(name.trim());
}

/**
 * Resolves the base type of a magic/normal item from its full name
 * (e.g. "Emperor's Lumbering Talisman of the Virtuoso" → "Lumbering Talisman").
 * Mirrors PoB's `Item.lua`: exact match first, then the longest base name contained in the item name.
 */
export function resolveMagicBaseType(itemName: string): string {
  const name = itemName.trim();
  if (!name) return name;
  const bases = loadBaseNames();
  if (bases.includes(name)) return name;
  let best = '';
  for (const base of getBaseNamesByLength()) {
    if (base.length <= best.length) continue;
    if (name.includes(base)) best = base;
  }
  return best || name;
}
