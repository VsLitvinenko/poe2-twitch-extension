import type { ItemRarity, TreeNodeFlag } from '@poe2-twitch/shared';

export function rarityClass(rarity: ItemRarity): string {
  return 'rarity-' + rarity.toLowerCase();
}

export function rarityLabel(rarity: ItemRarity): string {
  switch (rarity) {
    case 'UNIQUE':
      return 'Unique';
    case 'RARE':
      return 'Rare';
    case 'MAGIC':
      return 'Magic';
    default:
      return 'Normal';
  }
}

export function nodeFlagLabel(flags: readonly TreeNodeFlag[], ascendancyName?: string): string {
  if (flags.includes('classStart')) return 'Class start';
  if (flags.includes('ascendancyStart')) return 'Ascendancy';
  if (flags.includes('keystone')) return 'Keystone';
  if (flags.includes('jewelSocket')) return 'Jewel Socket';
  if (flags.includes('notable') && ascendancyName) return 'Ascendancy Notable';
  if (flags.includes('notable')) return 'Notable';
  if (flags.includes('multipleChoiceVariant')) return 'Variant';
  if (flags.includes('switchable')) return 'Switchable';
  if (flags.includes('attribute')) return 'Attribute';
  if (ascendancyName) return 'Ascendancy Passive';
  return 'Passive';
}
