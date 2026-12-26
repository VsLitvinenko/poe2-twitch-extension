#!/usr/bin/env node
/**
 * Builds the gem description dictionary from Path of Building PoE2 skill data.
 *
 * Usage:
 *   node scripts/build-gem-descriptions.mjs
 *
 * Downloads `src/Data/Skills/*.lua` from PathOfBuildingCommunity/PathOfBuilding-PoE2 (branch dev),
 * extracts the top-level `description` of every `skills["<id>"] = { ... }` entry and writes:
 *   data/gem-descriptions.json
 *   apps/extension/public/gems/descriptions.json  (served as a static asset to the frontend)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const POB_BRANCH = 'dev';
const POB_SKILL_URL = (file) =>
  `https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/${POB_BRANCH}/src/Data/Skills/${file}.lua`;

const SKILL_FILES = [
  'act_dex',
  'act_int',
  'act_str',
  'minion',
  'other',
  'spectre',
  'sup_dex',
  'sup_int',
  'sup_str',
];

const SKILL_HEADER_RE = /skills\["([^"]+)"\]\s*=\s*\{/g;

/** Unescapes a double-quoted Lua string body (without the surrounding quotes). */
function unescapeLuaString(raw) {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const esc = raw[++i];
    if (esc === undefined) break;
    switch (esc) {
      case 'n':
        out += '\n';
        break;
      case 't':
        out += '\t';
        break;
      case 'r':
        out += '\r';
        break;
      case '\\':
      case '"':
      case "'":
        out += esc;
        break;
      case 'x': {
        const hex = raw.slice(i + 1, i + 3);
        if (/^[0-9a-fA-F]{2}$/.test(hex)) {
          out += String.fromCharCode(parseInt(hex, 16));
          i += 2;
        }
        break;
      }
      case 'u': {
        const hex = raw.slice(i + 1, i + 5);
        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
          out += String.fromCharCode(parseInt(hex, 16));
          i += 4;
        }
        break;
      }
      case 'z':
        while (i + 1 < raw.length && /\s/.test(raw[i + 1])) i++;
        break;
      default:
        if (/[0-9]/.test(esc)) {
          const dec = raw.slice(i, i + 3).match(/^[0-9]{1,3}/)[0];
          out += String.fromCharCode(Number(dec));
          i += dec.length - 1;
        } else {
          out += esc;
        }
    }
  }
  return out;
}

/**
 * Extracts the top-level `description = "..."` of the skill table starting at `start`
 * (the index of the opening `{`). Walks the Lua source respecting nested tables, strings
 * and comments, so functions/calls inside the table (e.g. `preDamageFunc`) are skipped
 * without being evaluated.
 */
function readDescriptionAt(src, start) {
  let i = start;
  const n = src.length;
  let depth = 0;

  while (i < n) {
    const ch = src[i];

    // Line comment.
    if (ch === '-' && src[i + 1] === '-') {
      i += 2;
      if (src[i] === '[' && src[i + 1] === '[') {
        // Long comment: --[[ ... ]]
        const end = src.indexOf(']]', i + 2);
        i = end === -1 ? n : end + 2;
        continue;
      }
      while (i < n && src[i] !== '\n') i++;
      continue;
    }

    // String literal.
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const strStart = i;
      i++;
      while (i < n && src[i] !== quote) {
        if (src[i] === '\\') i++;
        i++;
      }
      const strEnd = i + 1;
      i = strEnd;
      if (depth === 1 && quote === '"') {
        const before = src.slice(Math.max(0, strStart - 32), strStart);
        if (/(^|[^A-Za-z0-9_])description\s*=\s*$/.test(before)) {
          return unescapeLuaString(src.slice(strStart + 1, strEnd - 1));
        }
      }
      continue;
    }

    if (ch === '{') {
      depth++;
      i++;
      continue;
    }
    if (ch === '}') {
      depth--;
      i++;
      if (depth === 0) return null;
      continue;
    }
    i++;
  }
  return null;
}

async function downloadSkillFile(file) {
  const url = POB_SKILL_URL(file);
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastError = err;
    }
  }
  throw new Error(`Failed to download skills/${file}.lua: ${lastError?.message ?? lastError}`);
}

const descriptions = new Map();
let blockCount = 0;
let missingCount = 0;

for (const file of SKILL_FILES) {
  const text = await downloadSkillFile(file);
  for (const match of text.matchAll(SKILL_HEADER_RE)) {
    blockCount++;
    const id = match[1];
    const description = readDescriptionAt(text, match.index + match[0].length - 1);
    const trimmed = description?.trim();
    if (!trimmed) {
      missingCount++;
      continue;
    }
    descriptions.set(id, trimmed);
  }
}

const sorted = Object.fromEntries(
  [...descriptions.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
);
const json = JSON.stringify(sorted);
const outputs = [
  path.join(repoRoot, 'data', 'gem-descriptions.json'),
  path.join(repoRoot, 'apps', 'extension', 'public', 'gems', 'descriptions.json'),
];

for (const out of outputs) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, json);
}

console.log(
  `Gem descriptions: ${Object.keys(sorted).length} skills ` +
    `(${blockCount} blocks, ${missingCount} without description), ${(json.length / 1024).toFixed(0)} KB`,
);
for (const out of outputs) {
  console.log(`  wrote ${path.relative(repoRoot, out)}`);
}
