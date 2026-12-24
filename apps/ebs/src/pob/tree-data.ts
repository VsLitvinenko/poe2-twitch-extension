import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../paths.js';
import type { TreeDataDto } from '@poe2-twitch/shared';
import { SUPPORTED_TREE_VERSIONS } from '@poe2-twitch/shared';

export function isSupportedTreeVersion(version: string): boolean {
  return (SUPPORTED_TREE_VERSIONS as readonly string[]).includes(version);
}

export function getTreeFilePath(version: string): string {
  return path.join(REPO_ROOT, 'data', 'tree', `${version}.json`);
}

const treeCache = new Map<string, { raw: string; data: TreeDataDto }>();

/**
 * Loads a supported tree version from `data/tree/<version>.json`.
 * Returns `null` for unknown versions; throws if the asset is missing on disk.
 */
export function loadTreeData(version: string): TreeDataDto | null {
  if (!isSupportedTreeVersion(version)) return null;
  const cached = treeCache.get(version);
  if (cached) return cached.data;

  const file = getTreeFilePath(version);
  const raw = fs.readFileSync(file, 'utf8');
  const data = JSON.parse(raw) as TreeDataDto;
  treeCache.set(version, { raw, data });
  return data;
}

/** Raw JSON text of a tree version (used by `GET /api/tree/:version`). */
export function getTreeRawJson(version: string): string | null {
  if (!isSupportedTreeVersion(version)) return null;
  const cached = treeCache.get(version);
  if (cached) return cached.raw;
  loadTreeData(version);
  return treeCache.get(version)?.raw ?? null;
}
