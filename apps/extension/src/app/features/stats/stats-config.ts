import type { StatDto } from '@poe2-twitch/shared';

export type StatGroupId = 'offense' | 'defense' | 'resources' | 'attributes';

export interface StatFormat {
  label: string;
  group: StatGroupId;
  format: 'int' | 'dec2' | 'percent' | 'percent2' | 'multiplier' | 'perSec';
  /** Key of the corresponding over-cap stat, shown as a secondary note. */
  overCapKey?: string;
  /** Higher values are usually better (used only for subtle styling). */
  goodWhenHigh?: boolean;
}

export const STAT_FORMATS: Record<string, StatFormat> = {
  CombinedDPS: { label: 'Combined DPS', group: 'offense', format: 'int' },
  TotalDPS: { label: 'Total DPS', group: 'offense', format: 'int' },
  AverageHit: { label: 'Average Hit', group: 'offense', format: 'int' },
  Speed: { label: 'Skill Speed', group: 'offense', format: 'dec2' },
  HitSpeed: { label: 'Hit Rate', group: 'offense', format: 'dec2' },
  CritChance: { label: 'Critical Hit Chance', group: 'offense', format: 'percent2' },
  CritMultiplier: { label: 'Critical Damage Bonus', group: 'offense', format: 'multiplier' },
  HitChance: { label: 'Hit Chance', group: 'offense', format: 'percent' },

  Armour: { label: 'Armour', group: 'defense', format: 'int' },
  Evasion: { label: 'Evasion', group: 'defense', format: 'int' },
  Ward: { label: 'Ward', group: 'defense', format: 'int' },
  TotalEHP: { label: 'Effective Hit Pool', group: 'defense', format: 'int' },
  PhysicalMaximumHitTaken: { label: 'Physical Max Hit', group: 'defense', format: 'int' },
  FireMaximumHitTaken: { label: 'Fire Max Hit', group: 'defense', format: 'int' },
  ColdMaximumHitTaken: { label: 'Cold Max Hit', group: 'defense', format: 'int' },
  LightningMaximumHitTaken: { label: 'Lightning Max Hit', group: 'defense', format: 'int' },
  ChaosMaximumHitTaken: { label: 'Chaos Max Hit', group: 'defense', format: 'int' },
  FireResist: { label: 'Fire Resistance', group: 'defense', format: 'percent', overCapKey: 'FireResistOverCap' },
  ColdResist: { label: 'Cold Resistance', group: 'defense', format: 'percent', overCapKey: 'ColdResistOverCap' },
  LightningResist: { label: 'Lightning Resistance', group: 'defense', format: 'percent', overCapKey: 'LightningResistOverCap' },
  ChaosResist: { label: 'Chaos Resistance', group: 'defense', format: 'percent', overCapKey: 'ChaosResistOverCap' },
  EffectiveBlockChance: { label: 'Block Chance', group: 'defense', format: 'percent' },
  EffectiveSpellSuppressionChance: { label: 'Spell Suppression', group: 'defense', format: 'percent' },
  EffectiveMovementSpeedMod: { label: 'Movement Speed', group: 'defense', format: 'multiplier' },

  Life: { label: 'Life', group: 'resources', format: 'int' },
  EnergyShield: { label: 'Energy Shield', group: 'resources', format: 'int' },
  Mana: { label: 'Mana', group: 'resources', format: 'int' },
  Spirit: { label: 'Spirit', group: 'resources', format: 'int' },
  SpiritUnreserved: { label: 'Unreserved Spirit', group: 'resources', format: 'int' },
  LifeRegenRecovery: { label: 'Life Regen', group: 'resources', format: 'perSec' },
  ManaRegenRecovery: { label: 'Mana Regen', group: 'resources', format: 'perSec' },

  Str: { label: 'Strength', group: 'attributes', format: 'int' },
  Dex: { label: 'Dexterity', group: 'attributes', format: 'int' },
  Int: { label: 'Intelligence', group: 'attributes', format: 'int' },
  PowerChargesMax: { label: 'Power Charges', group: 'attributes', format: 'int' },
  FrenzyChargesMax: { label: 'Frenzy Charges', group: 'attributes', format: 'int' },
  EnduranceChargesMax: { label: 'Endurance Charges', group: 'attributes', format: 'int' },
};

export const STAT_GROUP_LABELS: Record<StatGroupId, string> = {
  offense: 'Offense',
  defense: 'Defense',
  resources: 'Resources',
  attributes: 'Attributes',
};

export interface StatView {
  key: string;
  label: string;
  value: string;
  note: string | null;
}

const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const dec2Fmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatStatValue(value: number, format: StatFormat['format']): string {
  switch (format) {
    case 'int':
      return intFmt.format(Math.round(value));
    case 'dec2':
      return dec2Fmt.format(value);
    case 'percent':
      return `${Math.round(value * 10) / 10}%`;
    case 'percent2':
      return `${Math.round(value * 100) / 100}%`;
    case 'multiplier':
      return `${value.toFixed(2)}x`;
    case 'perSec':
      return `${Math.round(value * 10) / 10}/s`;
  }
}

export function buildStatGroups(stats: readonly StatDto[]): Record<StatGroupId, StatView[]> {
  const byKey = new Map(stats.map((s) => [s.key, s.value]));
  const groups: Record<StatGroupId, StatView[]> = {
    offense: [],
    defense: [],
    resources: [],
    attributes: [],
  };
  for (const stat of stats) {
    const fmt = STAT_FORMATS[stat.key];
    if (!fmt) continue;
    let note: string | null = null;
    if (fmt.overCapKey) {
      const overCap = byKey.get(fmt.overCapKey);
      if (overCap !== undefined && overCap > 0) {
        note = `+${overCap}% over cap`;
      }
    }
    groups[fmt.group].push({
      key: stat.key,
      label: fmt.label,
      value: formatStatValue(stat.value, fmt.format),
      note,
    });
  }
  return groups;
}
