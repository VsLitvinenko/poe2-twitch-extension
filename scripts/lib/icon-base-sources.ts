import {
  GEM_ICON_ALIASES,
  characterIconKey,
  gemIconKey,
  itemIconKey,
  type IconRequest,
} from '../../apps/ebs/src/icons/icon-resolver.js';

/**
 * Input parsing helpers for `scripts/build-icon-base.mts`: they turn Path of Building
 * data files and the repo data files into the icon requests used by EBS at runtime.
 */

export interface TreeClass {
  name: string;
  ascendancies: { name: string }[];
}

export interface PobUnique {
  name: string;
  /** Base type (empty when the block has no base type line). */
  baseType: string;
}

/** Lines that may appear between the unique name and its base type (e.g. version variants). */
const POB_UNIQUE_META_RE =
  /^(?:Variant|Version|League|Source|Requires Level|Implicits|Drop Level|Note|Tags|Limit|Stack Size)\b/i;

export interface PobGem {
  name: string;
  baseTypeName: string | null;
  gemFamily: string | null;
}

/** Parses the `classes` array of a passive tree JSON (`data/tree/1_0.json`). */
export function parseTreeClasses(tree: unknown): TreeClass[] {
  const classes = (tree as { classes?: unknown } | null)?.classes;
  if (!Array.isArray(classes)) return [];
  const result: TreeClass[] = [];
  for (const entry of classes) {
    const cls = entry as { name?: unknown; ascendancies?: unknown };
    if (typeof cls?.name !== 'string' || !cls.name.trim()) continue;
    const ascendancies = Array.isArray(cls.ascendancies)
      ? cls.ascendancies
          .map((asc) => (asc as { name?: unknown })?.name)
          .filter((name): name is string => typeof name === 'string' && name.trim() !== '')
          .map((name) => ({ name }))
      : [];
    result.push({ name: cls.name, ascendancies });
  }
  return result;
}

function unescapeLuaString(raw: string): string {
  return raw.replace(/\\(["\\])/g, '$1');
}

/**
 * Parses a Path of Building PoE2 unique item file (`src/Data/Uniques/<slot>.lua`).
 * Each entry is a `[[ ... ]]` block whose first line is the unique name; the base type is
 * the first following line that is not metadata (`Version:`, `Variant:`, `Source:`, ...).
 * Variant prefixes like `{variant:1}` are stripped from the base type.
 */
export function parsePobUniqueBlocks(lua: string): PobUnique[] {
  const result: PobUnique[] = [];
  for (const match of lua.matchAll(/\[\[([\s\S]*?)\]\]/g)) {
    const lines = (match[1] ?? '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line !== '');
    const name = lines[0];
    if (!name || /^(?:Variant|Version):/i.test(name)) continue;
    let baseType = '';
    for (const line of lines.slice(1)) {
      if (POB_UNIQUE_META_RE.test(line)) continue;
      if (/^\{variant:/i.test(line)) {
        // Variant-tagged base type (`{variant:1}Furtive Wraps`): use it when a name follows.
        const stripped = line.replace(/^(?:\{[^}]*\})+/, '').trim();
        if (stripped) {
          baseType = stripped;
          break;
        }
        continue;
      }
      if (line.startsWith('{')) continue;
      baseType = line;
      break;
    }
    result.push({ name, baseType });
  }
  return result;
}

/**
 * Parses programmatically generated uniques from PoB `src/Data/Uniques/Special/Generated.lua`.
 * Those are not `[[ ... ]]` blocks: each unique is a Lua table of string literals
 * (`local megalomaniac = { "Megalomaniac", "Diamond", ... }`) appended to
 * `data.uniques.generated` via `table.insert(data.uniques.generated, table.concat(<var>, "\n"))`.
 * Only tables actually appended to `data.uniques.generated` are used (helper tables like
 * `excludedItemKeystones` or `baseModNames` are ignored). The first entry is the name, the
 * second the base type.
 */
export function parsePobGeneratedUniques(lua: string): PobUnique[] {
  const generatedVars = new Set<string>();
  for (const match of lua.matchAll(
    /table\.insert\(\s*data\.uniques\.generated\s*,\s*table\.concat\(\s*([A-Za-z_]\w*)\s*,/g,
  )) {
    if (match[1]) generatedVars.add(match[1]);
  }
  if (generatedVars.size === 0) return [];

  const result: PobUnique[] = [];
  const lines = lua.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const header = /^\s*local\s+([A-Za-z_]\w*)\s*=\s*\{\s*(?:--.*)?$/.exec(lines[i] ?? '');
    if (!header || !generatedVars.has(header[1] ?? '')) continue;
    const entries: string[] = [];
    for (let j = i + 1; j < lines.length; j++) {
      const line = (lines[j] ?? '').trim();
      if (line === '' || line.startsWith('--')) continue;
      if (line === '}') break;
      const literal = /^"((?:[^"\\]|\\.)*)"\s*,?\s*(?:--.*)?$/.exec(line);
      if (literal?.[1] !== undefined) entries.push(unescapeLuaString(literal[1]));
    }
    const name = entries[0]?.trim();
    if (!name) continue;
    result.push({ name, baseType: entries[1]?.trim() ?? '' });
  }
  return result;
}

/**
 * Parses Path of Building PoE2 gem data (`src/Data/Gems.lua`): every
 * `["Metadata/..."] = { name = "...", baseTypeName = "...", gemFamily = "..." }` entry.
 */
export function parsePobGems(lua: string): PobGem[] {
  const result: PobGem[] = [];
  const blocks = lua.split(/\n\s*\["Metadata\//).slice(1);
  for (const block of blocks) {
    const nameRaw = /\bname\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(block)?.[1];
    if (!nameRaw) continue;
    const name = unescapeLuaString(nameRaw).trim();
    if (!name) continue;
    const baseTypeRaw = /\bbaseTypeName\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(block)?.[1];
    const gemFamilyRaw = /\bgemFamily\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(block)?.[1];
    result.push({
      name,
      baseTypeName: baseTypeRaw ? unescapeLuaString(baseTypeRaw).trim() || null : null,
      gemFamily: gemFamilyRaw ? unescapeLuaString(gemFamilyRaw).trim() || null : null,
    });
  }
  return result;
}

/** Same rule as `@poe2-twitch/shared` `stripRunicBasePrefix` (kept local so the script needs no build). */
const RUNIC_BASE_PREFIX_RE = /^(?:Runeforged|Runemastered)\s+/i;
function stripRunicBasePrefix(name: string): string {
  const trimmed = name.trim();
  const stripped = trimmed.replace(RUNIC_BASE_PREFIX_RE, '').trim();
  return stripped || trimmed;
}

function dedupeQueries(names: readonly (string | null | undefined)[]): string[] {
  return [...new Set(names.map((name) => (name ?? '').trim()).filter(Boolean))];
}

export interface IconBaseSources {
  classes: readonly TreeClass[];
  itemBases: readonly string[];
  uniques: readonly PobUnique[];
  gems: readonly PobGem[];
}

/**
 * Builds the icon requests matching what EBS asks for at runtime (`collectIconRequests`
 * in `apps/ebs/src/pob/parse.ts`): characters/ascendancies, item bases (runic-prefixed
 * bases map to the ordinary base), unique items and gems.
 */
export function collectIconBaseRequests(sources: IconBaseSources): IconRequest[] {
  const requests: IconRequest[] = [];
  const byKey = new Map<string, IconRequest>();
  const add = (request: IconRequest): void => {
    const existing = byKey.get(request.key);
    if (existing) {
      // Same key (e.g. ordinary base and its runic variant): keep all candidate pages.
      if (existing.kind !== 'character' && request.kind !== 'character') {
        existing.queries = dedupeQueries([...existing.queries, ...request.queries]);
      }
      return;
    }
    byKey.set(request.key, request);
    requests.push(request);
  };

  for (const cls of sources.classes) {
    add({ key: characterIconKey(cls.name, ''), kind: 'character', className: cls.name, ascendancy: '' });
    for (const asc of cls.ascendancies) {
      add({
        key: characterIconKey(cls.name, asc.name),
        kind: 'character',
        className: cls.name,
        ascendancy: asc.name,
      });
    }
  }

  for (const base of sources.itemBases) {
    const trimmed = base.trim();
    if (!trimmed) continue;
    const ordinary = stripRunicBasePrefix(trimmed);
    const queries = dedupeQueries([ordinary, trimmed]);
    add({ key: itemIconKey(ordinary), kind: 'item', queries });
  }

  for (const unique of sources.uniques) {
    const name = unique.name.trim();
    if (!name) continue;
    const queries = dedupeQueries([name, unique.baseType]);
    add({ key: itemIconKey(name), kind: 'item', queries });
  }

  const gemAliasTargets = new Set<string>();
  for (const gem of sources.gems) {
    const name = gem.name.trim();
    if (!name) continue;
    if (name.includes('{')) {
      // Templated minion gems (`Companion: {0}`, `Spectre: {0}`, `Soul Crystal: {0}`): at runtime
      // PoB replaces `{0}` with a minion name, and the icon is the base gem's icon.
      const alias = GEM_ICON_ALIASES.find((entry) => name.startsWith(entry.prefix));
      if (alias) gemAliasTargets.add(alias.gemName);
      continue;
    }
    const queries = dedupeQueries([name, gem.baseTypeName, gem.gemFamily]);
    add({ key: gemIconKey(name), kind: 'gem', queries });
  }
  for (const target of gemAliasTargets) {
    add({ key: gemIconKey(target), kind: 'gem', queries: [target] });
  }

  return requests;
}
