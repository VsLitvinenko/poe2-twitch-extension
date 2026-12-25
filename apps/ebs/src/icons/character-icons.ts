/**
 * Character portrait icons (134×104 webp from poe2db.tw) keyed by class / ascendancy name.
 * The header shows the ascendancy portrait, or the base class portrait when no ascendancy is chosen.
 */

const CHARACTER_ICON_BASE = 'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/';

const ASCENDANCY_ICONS: Readonly<Record<string, string>> = {
  deadeye: 'IconDexFour_Ranger1',
  pathfinder: 'IconDexFour_Ranger3',
  amazon: 'IconDexFourb_Huntress1',
  'spirit walker': 'IconDexFourb_Huntress2',
  ritualist: 'IconDexFourb_Huntress3',
  titan: 'IconStrFourb_Warrior1',
  warbringer: 'IconStrFourb_Warrior2',
  'smith of kitava': 'IconStrFourb_Warrior3',
  'master at arms': 'IconStrDexFour_Duelist1',
  knight: 'IconStrDexFour_Duelist2',
  tactician: 'IconStrDexFourb_Mercenary1',
  witchhunter: 'IconStrDexFourb_Mercenary2',
  'gemling legionnaire': 'IconStrDexFourb_Mercenary3',
  oracle: 'IconStrIntFourb_Druid1',
  shaman: 'IconStrIntFourb_Druid2',
  infernalist: 'IconIntFour_Witch1',
  'blood mage': 'IconIntFour_Witch2',
  lich: 'IconIntFour_Witch3',
  'abyssal lich': 'IconIntFour_Witch3b',
  stormweaver: 'IconIntFourb_Sorceress1',
  chronomancer: 'IconIntFourb_Sorceress2',
  'disciple of varashta': 'IconIntFourb_Sorceress3',
  assassin: 'IconDexIntFour_Shadow1',
  infiltrator: 'IconDexIntFour_Shadow2',
  'martial artist': 'IconDexIntFourb_Monk1',
  invoker: 'IconDexIntFourb_Monk2',
  'acolyte of chayula': 'IconDexIntFourb_Monk3',
};

const CLASS_ICONS: Readonly<Record<string, string>> = {
  ranger: 'IconDexFour',
  huntress: 'IconDexFourb',
  warrior: 'IconStrFourb',
  duelist: 'IconStrDexFour',
  mercenary: 'IconStrDexFourb',
  druid: 'IconStrIntFourb',
  witch: 'IconIntFour',
  sorceress: 'IconIntFourb',
  shadow: 'IconDexIntFour',
  monk: 'IconDexIntFourb',
};

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function iconUrl(fileName: string | undefined): string | null {
  return fileName ? `${CHARACTER_ICON_BASE}${fileName}.webp` : null;
}

/**
 * Resolves the portrait URL for a build: the ascendancy icon when an ascendancy is chosen
 * (and known), otherwise the base class icon. Returns `null` when neither is known.
 */
export function characterIconUrl(className: string, ascendancy: string): string | null {
  const ascKey = normalizeName(ascendancy);
  if (ascKey) {
    const ascIcon = ASCENDANCY_ICONS[ascKey];
    if (ascIcon) return iconUrl(ascIcon);
  }
  return iconUrl(CLASS_ICONS[normalizeName(className)]);
}
