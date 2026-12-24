import type { StatDto } from '@poe2-twitch/shared';
import { toNumber } from './util.js';
import type { PobBuildXml } from './xml-types.js';

/**
 * Curated list of `<PlayerStat>` keys shown in the Stats tab (order preserved).
 * Mirrors `apps/extension/src/app/features/stats/stats-config.ts`.
 */
export const CURATED_STAT_KEYS = [
  'CombinedDPS',
  'TotalDPS',
  'AverageHit',
  'Speed',
  'HitSpeed',
  'CritChance',
  'CritMultiplier',
  'HitChance',
  'Life',
  'EnergyShield',
  'Mana',
  'Spirit',
  'SpiritUnreserved',
  'Armour',
  'Evasion',
  'Ward',
  'TotalEHP',
  'PhysicalMaximumHitTaken',
  'FireMaximumHitTaken',
  'ColdMaximumHitTaken',
  'LightningMaximumHitTaken',
  'ChaosMaximumHitTaken',
  'FireResist',
  'ColdResist',
  'LightningResist',
  'ChaosResist',
  'FireResistOverCap',
  'ColdResistOverCap',
  'LightningResistOverCap',
  'ChaosResistOverCap',
  'EffectiveBlockChance',
  'EffectiveSpellSuppressionChance',
  'EffectiveMovementSpeedMod',
  'LifeRegenRecovery',
  'ManaRegenRecovery',
  'Str',
  'Dex',
  'Int',
  'PowerChargesMax',
  'FrenzyChargesMax',
  'EnduranceChargesMax',
] as const;

/** Extracts the curated `<PlayerStat>` values from `<Build>` in display order. */
export function parseStats(buildXml: PobBuildXml | undefined): StatDto[] {
  const values = new Map<string, number>();
  for (const stat of buildXml?.PlayerStat ?? []) {
    const key = (stat.stat ?? '').trim();
    const value = toNumber(stat.value);
    if (key && value !== null && !values.has(key)) values.set(key, value);
  }
  const result: StatDto[] = [];
  for (const key of CURATED_STAT_KEYS) {
    const value = values.get(key);
    if (value !== undefined) result.push({ key, value });
  }
  return result;
}
