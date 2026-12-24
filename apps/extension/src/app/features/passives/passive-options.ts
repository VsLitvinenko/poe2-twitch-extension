import type { PassivesDto, TreeNodeDto, TreeNodeOptionDto } from '@poe2-twitch/shared';

export interface ChosenOption {
  name: string;
  stats: string[];
  icon?: string;
}

const ATTRIBUTE_OPTIONS: Record<'str' | 'dex' | 'int', ChosenOption> = {
  str: {
    name: 'Strength',
    stats: ['+5 to Strength'],
    icon: 'Art/2DArt/SkillIcons/passives/plusstrength.dds',
  },
  dex: {
    name: 'Dexterity',
    stats: ['+5 to Dexterity'],
    icon: 'Art/2DArt/SkillIcons/passives/plusdexterity.dds',
  },
  int: {
    name: 'Intelligence',
    stats: ['+5 to Intelligence'],
    icon: 'Art/2DArt/SkillIcons/passives/plusintelligence.dds',
  },
};

/**
 * Resolves which option of a multi-choice node is active for the build:
 * variant overrides (`<VariantOverride>`) win, then attribute overrides (`<AttributeOverride>`),
 * then class-keyed switchable options (e.g. Witch-flavoured "Spell Damage" nodes).
 *
 * Note: switchable options depend only on the class, so callers rendering unallocated nodes
 * must ignore the result for them.
 */
export function resolveChosenOption(
  node: TreeNodeDto,
  passives: PassivesDto,
  className: string,
): ChosenOption | null {
  const variant = passives.variantOverrides.find((v) => v.nodeId === node.id);
  if (variant) {
    return { name: variant.name, stats: variant.stats };
  }

  if (node.flags.includes('attribute')) {
    const { strNodes, dexNodes, intNodes } = passives.attributeOverride;
    if (strNodes.includes(node.id)) return ATTRIBUTE_OPTIONS.str;
    if (dexNodes.includes(node.id)) return ATTRIBUTE_OPTIONS.dex;
    if (intNodes.includes(node.id)) return ATTRIBUTE_OPTIONS.int;
    return null;
  }

  if (node.flags.includes('switchable') && node.options?.length) {
    const option: TreeNodeOptionDto | undefined = node.options.find((o) => o.key === className);
    if (option) {
      return { name: option.name, stats: option.stats, ...(option.icon ? { icon: option.icon } : {}) };
    }
  }

  return null;
}
