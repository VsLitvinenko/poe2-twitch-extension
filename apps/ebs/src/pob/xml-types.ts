/** Minimal typings for the PoB2 XML shape we consume (fast-xml-parser output, all values are strings). */

export interface PobPlayerStatXml {
  stat?: string;
  value?: string;
}

export interface PobBuildXml {
  className?: string;
  ascendClassName?: string;
  level?: string;
  mainSocketGroup?: string;
  PlayerStat?: PobPlayerStatXml[];
}

export interface PobModRangeXml {
  id?: string;
  range?: string;
}

export interface PobItemXml {
  id?: string;
  '#text'?: string;
  ModRange?: PobModRangeXml[];
}

export interface PobSlotXml {
  itemId?: string;
  name?: string;
  active?: string;
}

export interface PobItemSetXml {
  id?: string;
  title?: string;
  weaponSet?: string;
  Slot?: PobSlotXml[];
}

export interface PobItemsXml {
  activeItemSet?: string;
  weaponSet?: string;
  Item?: PobItemXml[];
  ItemSet?: PobItemSetXml[];
}

export interface PobGemXml {
  nameSpec?: string;
  gemId?: string;
  skillId?: string;
  variantId?: string;
  level?: string;
  quality?: string;
  enabled?: string;
}

export interface PobWeaponSetXml {
  nodes?: string;
}

export interface PobSkillXml {
  enabled?: string;
  label?: string;
  mainActiveSkill?: string;
  source?: string;
  slot?: string;
  set1?: string;
  set2?: string;
  set3?: string;
  [key: `set${number}`]: string | undefined;
  Gem?: PobGemXml[];
}

export interface PobSkillSetXml {
  id?: string;
  Skill?: PobSkillXml[];
}

export interface PobSkillsXml {
  activeSkillSet?: string;
  SkillSet?: PobSkillSetXml[];
}

export interface PobVariantOverrideXml {
  nodeId?: string;
  effectId?: string;
}

export interface PobAttributeOverrideXml {
  strNodes?: string;
  dexNodes?: string;
  intNodes?: string;
}

export interface PobSocketXml {
  nodeId?: string;
  itemId?: string;
}

export interface PobSpecXml {
  treeVersion?: string;
  nodes?: string;
  ascendancyInternalId?: string;
  WeaponSet1?: PobWeaponSetXml;
  WeaponSet2?: PobWeaponSetXml;
  WeaponSet3?: PobWeaponSetXml;
  [key: `WeaponSet${number}`]: PobWeaponSetXml | undefined;
  Sockets?: { Socket?: PobSocketXml[] };
  Overrides?: {
    VariantOverride?: PobVariantOverrideXml[];
    AttributeOverride?: PobAttributeOverrideXml;
  };
}

export interface PobTreeXml {
  activeSpec?: string;
  Spec?: PobSpecXml[];
}

export interface PobRootXml {
  Build?: PobBuildXml;
  Items?: PobItemsXml;
  Skills?: PobSkillsXml;
  Tree?: PobTreeXml;
}
