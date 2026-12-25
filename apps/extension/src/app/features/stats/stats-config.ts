import type { StatDto } from '@poe2-twitch/shared';

export type StatGroupId = 'offense' | 'defense' | 'resources' | 'character';

export type StatFormat =
  | 'int'
  | 'dec2'
  | 'percent'
  | 'percent2'
  | 'multiplier'
  | 'perSec'
  | 'compact';

/** Semantic colour of a stat value (element / attribute). */
export type StatTone = 'fire' | 'cold' | 'lightning' | 'chaos' | 'str' | 'dex' | 'int';

interface StatItemDef {
  key: string;
  /** Full name, used for tooltips and accessibility. */
  label: string;
  format: StatFormat;
  tone?: StatTone;
  /** Key of the corresponding over-cap stat. */
  overCapKey?: string;
}

interface StatRowDef {
  id: string;
  label: string;
  items: readonly StatItemDef[];
}

export interface StatSegmentView {
  key: string;
  value: string;
  tone: StatTone | null;
  title: string;
}

export interface StatRowView {
  id: string;
  label: string;
  segments: StatSegmentView[];
}

const singleStatRow = (key: string, label: string, format: StatFormat): StatRowDef => ({
  id: key,
  label,
  items: [{ key, label, format }],
});

export const STAT_GROUP_ORDER: readonly StatGroupId[] = ['offense', 'defense', 'resources', 'character'];

export const STAT_GROUP_LABELS: Record<StatGroupId, string> = {
  offense: 'Offense',
  defense: 'Defense',
  resources: 'Resources',
  character: 'Character',
};

const GROUP_LAYOUT: Record<StatGroupId, readonly StatRowDef[]> = {
  offense: [
    singleStatRow('CombinedDPS', 'Combined DPS', 'int'),
    singleStatRow('TotalDPS', 'Total DPS', 'int'),
    singleStatRow('AverageHit', 'Average Hit', 'int'),
    singleStatRow('Speed', 'Skill Speed', 'dec2'),
    singleStatRow('HitSpeed', 'Hit Rate', 'dec2'),
    singleStatRow('CritChance', 'Critical Hit Chance', 'percent2'),
    singleStatRow('CritMultiplier', 'Critical Damage Bonus', 'multiplier'),
    singleStatRow('HitChance', 'Hit Chance', 'percent'),
  ],
  defense: [
    singleStatRow('Armour', 'Armour', 'int'),
    singleStatRow('Evasion', 'Evasion', 'int'),
    singleStatRow('Ward', 'Ward', 'int'),
    {
      id: 'resistances',
      label: 'Resistances',
      items: [
        { key: 'FireResist', label: 'Fire Resistance', format: 'percent', tone: 'fire', overCapKey: 'FireResistOverCap' },
        { key: 'ColdResist', label: 'Cold Resistance', format: 'percent', tone: 'cold', overCapKey: 'ColdResistOverCap' },
        {
          key: 'LightningResist',
          label: 'Lightning Resistance',
          format: 'percent',
          tone: 'lightning',
          overCapKey: 'LightningResistOverCap',
        },
        { key: 'ChaosResist', label: 'Chaos Resistance', format: 'percent', tone: 'chaos', overCapKey: 'ChaosResistOverCap' },
      ],
    },
    singleStatRow('TotalEHP', 'Effective Hit Pool', 'int'),
    {
      id: 'maxHit',
      label: 'Max Hit',
      items: [
        { key: 'PhysicalMaximumHitTaken', label: 'Physical Max Hit', format: 'compact' },
        { key: 'FireMaximumHitTaken', label: 'Fire Max Hit', format: 'compact', tone: 'fire' },
        { key: 'ColdMaximumHitTaken', label: 'Cold Max Hit', format: 'compact', tone: 'cold' },
        { key: 'LightningMaximumHitTaken', label: 'Lightning Max Hit', format: 'compact', tone: 'lightning' },
        { key: 'ChaosMaximumHitTaken', label: 'Chaos Max Hit', format: 'compact', tone: 'chaos' },
      ],
    },
    singleStatRow('EffectiveBlockChance', 'Block Chance', 'percent'),
    singleStatRow('EffectiveSpellSuppressionChance', 'Spell Suppression', 'percent'),
  ],
  resources: [
    singleStatRow('Life', 'Life', 'int'),
    singleStatRow('EnergyShield', 'Energy Shield', 'int'),
    singleStatRow('Mana', 'Mana', 'int'),
    singleStatRow('Spirit', 'Spirit', 'int'),
    singleStatRow('LifeRegenRecovery', 'Life Regen', 'perSec'),
    singleStatRow('ManaRegenRecovery', 'Mana Regen', 'perSec'),
  ],
  character: [
    {
      id: 'attributes',
      label: 'Attributes',
      items: [
        { key: 'Str', label: 'Strength', format: 'int', tone: 'str' },
        { key: 'Dex', label: 'Dexterity', format: 'int', tone: 'dex' },
        { key: 'Int', label: 'Intelligence', format: 'int', tone: 'int' },
      ],
    },
    {
      id: 'charges',
      label: 'Charges',
      items: [
        { key: 'EnduranceChargesMax', label: 'Endurance Charges', format: 'int', tone: 'str' },
        { key: 'FrenzyChargesMax', label: 'Frenzy Charges', format: 'int', tone: 'dex' },
        { key: 'PowerChargesMax', label: 'Power Charges', format: 'int', tone: 'int' },
      ],
    },
    singleStatRow('EffectiveMovementSpeedMod', 'Movement Speed', 'multiplier'),
  ],
};

const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const dec2Fmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function trimZero(value: string): string {
  return value.endsWith('.0') ? value.slice(0, -2) : value;
}

/** Compact notation for large values: 9076 → 9.1k, 32310 → 32k, 17940 → 18k. */
function formatCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}${trimZero((abs / 1_000_000).toFixed(1))}m`;
  }
  if (abs >= 10_000) {
    return `${sign}${Math.round(abs / 1_000)}k`;
  }
  if (abs >= 1_000) {
    return `${sign}${trimZero((abs / 1_000).toFixed(1))}k`;
  }
  return intFmt.format(Math.round(value));
}

export function formatStatValue(value: number, format: StatFormat): string {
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
    case 'compact':
      return formatCompact(value);
  }
}

export function buildStatGroups(stats: readonly StatDto[]): Record<StatGroupId, StatRowView[]> {
  const byKey = new Map(stats.map((s) => [s.key, s.value]));
  const groups: Record<StatGroupId, StatRowView[]> = {
    offense: [],
    defense: [],
    resources: [],
    character: [],
  };

  for (const groupId of STAT_GROUP_ORDER) {
    for (const rowDef of GROUP_LAYOUT[groupId]) {
      const segments: StatSegmentView[] = [];

      for (const item of rowDef.items) {
        const raw = byKey.get(item.key);
        if (raw === undefined || raw === 0) continue;

        const value = formatStatValue(raw, item.format);
        let title = `${item.label}: ${value}`;
        if (item.overCapKey) {
          const overCap = byKey.get(item.overCapKey);
          if (overCap !== undefined && overCap > 0) {
            title += ` (+${overCap}% over cap)`;
          }
        }

        segments.push({
          key: item.key,
          value,
          tone: item.tone ?? null,
          title,
        });
      }

      if (segments.length === 0) continue;

      groups[groupId].push({
        id: rowDef.id,
        label: rowDef.label,
        segments,
      });
    }
  }

  return groups;
}
