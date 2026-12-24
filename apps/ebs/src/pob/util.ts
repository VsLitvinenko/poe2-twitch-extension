/** Small helpers shared by the PoB parsers. */

/** Parses a PoB XML numeric attribute. Returns `null` for missing, empty or `"nil"` values. */
export function toNumber(value: string | number | undefined | null): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === 'nil') return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Parses a comma-separated list of numeric ids (e.g. `nodes="52,344,1433"`). */
export function parseIdList(value: string | undefined | null): number[] {
  if (!value) return [];
  return value
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map(Number)
    .filter((id) => Number.isFinite(id));
}
