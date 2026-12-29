export type IconKind = 'gem' | 'item' | 'character';

/** Cache key for a gem icon (`gem:<nameSpec>`). */
export function gemIconKey(name: string): string {
  return `gem:${name.trim()}`;
}

export interface GemIconAlias {
  /** Name prefix used by PoB for the templated gem (e.g. `Companion: Zekoa, the Headcrusher`). */
  prefix: string;
  /** Base gem whose icon is shown for the templated gem. */
  gemName: string;
}

/**
 * Templated minion gems in PoB (`Companion: <beast>`, `Spectre: <spectre>`, `Soul Crystal: <minion>`)
 * share the icon of the base gem that grants them. Maps the name prefix to that base gem name.
 */
export const GEM_ICON_ALIASES: readonly GemIconAlias[] = [
  { prefix: 'Companion:', gemName: 'Tame Beast' },
  { prefix: 'Spectre:', gemName: 'Bind Spectre' },
  { prefix: 'Soul Crystal:', gemName: 'His Grave Command' },
];

/** Resolves a gem name to the name whose icon it uses (templated minion gems map to their base gem). */
export function gemIconName(name: string): string {
  const trimmed = name.trim();
  for (const { prefix, gemName } of GEM_ICON_ALIASES) {
    if (trimmed.startsWith(prefix)) return gemName;
  }
  return trimmed;
}

/** Cache key for an item icon (`item:<unique name>` or `item:<ordinary base type>`). */
export function itemIconKey(name: string): string {
  return `item:${name.trim()}`;
}

/** Normalizes a class/ascendancy name: trims, collapses whitespace and lower-cases. */
export function normalizeCharacterName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Cache key for a character portrait (`character:<class>|<ascendancy>`). */
export function characterIconKey(className: string, ascendancy: string): string {
  return `character:${normalizeCharacterName(className)}|${normalizeCharacterName(ascendancy)}`;
}

export interface GemIconRequest {
  /** Cache key (see `gemIconKey`). */
  key: string;
  kind: 'gem';
  /** Candidate page names in priority order. */
  queries: string[];
}

export interface ItemIconRequest {
  /** Cache key (see `itemIconKey`). */
  key: string;
  kind: 'item';
  /** Candidate page names in priority order (e.g. unique name, then base type). */
  queries: string[];
}

export interface CharacterIconRequest {
  /** Cache key (see `characterIconKey`). */
  key: string;
  kind: 'character';
  className: string;
  ascendancy: string;
}

export type IconRequest = GemIconRequest | ItemIconRequest | CharacterIconRequest;

/**
 * Strategy contract for icon resolution.
 * Implementations resolve a batch of icon requests to URL maps (key → URL or null).
 */
export abstract class IconResolver {
  /** Resolves a batch of icons; returns a map key → URL (or null). */
  abstract resolveAll(requests: readonly IconRequest[]): Promise<Map<string, string | null>>;

  /** Waits for pending cache writes (useful in tests and graceful shutdown). */
  async flush(): Promise<void> {}
}

/** Resolver that never produces icons: every request resolves to `null` without network or cache. */
export class NullIconResolver extends IconResolver {
  override async resolveAll(requests: readonly IconRequest[]): Promise<Map<string, string | null>> {
    return new Map(requests.map((request) => [request.key, null]));
  }
}
