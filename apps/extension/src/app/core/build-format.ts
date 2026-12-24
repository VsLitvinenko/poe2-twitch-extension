import type { ItemRarity, TreeNodeFlag } from '@poe2-twitch/shared';

export const ICON_BASE_URL = 'https://cdn.poe2db.tw/image/';

/** Resolves a raw `.dds` path from `tree.json` to a webp icon on the poe2db CDN. */
export function treeIconUrl(rawIcon: string | undefined | null): string | null {
  if (!rawIcon) {
    return null;
  }
  const webp = rawIcon.replace(/\.dds$/i, '.webp');
  // `bonusicons` (tattoo/clan/quest artwork) are not published on the CDN: fall back to a drawn circle.
  if (/bonusicons/i.test(webp)) {
    return null;
  }
  return ICON_BASE_URL + webp;
}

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
