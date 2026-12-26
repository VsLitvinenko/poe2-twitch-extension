import type { GemDto, SkillGroupDto } from '@poe2-twitch/shared';
import { toNumber } from './util.js';
import type { PobGemXml, PobSkillXml, PobSkillsXml } from './xml-types.js';

const SUPPORT_GEM_RE = /support/i;

export function isSupportGem(gem: Pick<PobGemXml, 'gemId'>): boolean {
  return SUPPORT_GEM_RE.test(gem.gemId ?? '');
}

function parseGem(gem: PobGemXml): GemDto {
  return {
    name: (gem.nameSpec ?? '').trim(),
    gemId: gem.gemId ?? '',
    skillId: gem.skillId ?? '',
    variantId: gem.variantId ?? '',
    level: toNumber(gem.level) ?? 0,
    quality: toNumber(gem.quality) ?? 0,
    enabled: gem.enabled !== 'false',
    isSupport: isSupportGem(gem),
    iconUrl: null,
  };
}

function parseGroupWeaponSets(skill: PobSkillXml, weaponSetCount: number): number[] {
  const total = Math.max(2, Math.trunc(weaponSetCount) || 2);
  const active: number[] = [];
  for (let set = 1; set <= total; set++) {
    const raw = (skill as Record<string, unknown>)[`set${set}`];
    if (typeof raw !== 'string') {
      // Saved before set 3 existed: PoB enables set 3 unless set1/set2 was disabled.
      active.push(set);
      continue;
    }
    if (raw.trim() !== 'false') active.push(set);
  }
  return active.length > 0 ? active : Array.from({ length: total }, (_, i) => i + 1);
}

/**
 * Parses skill groups of the active `SkillSet` (all `<Skill>` elements, in file order).
 * `mainSocketGroup` from `<Build>` is a 1-based index into this list.
 * `weaponSetCount` limits the reported `weaponSets` (missing `setN` attributes count as enabled).
 */
export function parseSkillGroups(
  skillsXml: PobSkillsXml | undefined,
  mainSocketGroupRaw: string | undefined,
  weaponSetCount: number,
): SkillGroupDto[] {
  if (!skillsXml) return [];
  const sets = skillsXml.SkillSet ?? [];
  const activeSet = sets.find((set) => set.id === skillsXml.activeSkillSet) ?? sets[0];
  if (!activeSet) return [];

  const mainIndex = toNumber(mainSocketGroupRaw);

  return (activeSet.Skill ?? []).map((skill: PobSkillXml, i: number): SkillGroupDto => {
    const gems = (skill.Gem ?? []).map(parseGem);
    const index = i + 1;
    const label = (skill.label ?? '').trim() || gems[0]?.name || `Group ${index}`;
    return {
      index,
      label,
      enabled: skill.enabled !== 'false',
      isMain: mainIndex !== null && index === mainIndex,
      source: skill.source ? skill.source : null,
      slot: skill.slot ? skill.slot : null,
      weaponSets: parseGroupWeaponSets(skill, weaponSetCount),
      gems,
    };
  });
}

/** Name of the main skill: the first active (non-support) gem of the main group. */
export function resolveMainSkillName(
  groups: readonly SkillGroupDto[],
  mainSocketGroupRaw: string | undefined,
): string | null {
  const mainIndex = toNumber(mainSocketGroupRaw);
  const group =
    (mainIndex !== null ? groups.find((g) => g.index === mainIndex) : undefined) ??
    groups.find((g) => g.isMain);
  if (!group) return null;
  return (group.gems.find((g) => !g.isSupport) ?? group.gems[0])?.name ?? null;
}
