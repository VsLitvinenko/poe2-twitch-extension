import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import {
  CHARM_SLOTS,
  isWeaponSetSlot,
  shouldShowBondedMods,
  weaponSlotLabel,
  type ItemDto,
  type ItemSlot as ItemSlotName,
  type WeaponSlotBase,
} from '@poe2-twitch/shared';
import { BuildStore } from '../../core/build-store';
import { ItemSlot } from './item-slot/item-slot';
import { ItemTooltip } from './item-tooltip/item-tooltip';

interface SlotDef {
  /** Stable key for tracking (the label changes with the active weapon set). */
  key: string;
  /** PoB slot label used to look up the item (weapon slots only for weapon set 1). */
  label: ItemSlotName;
  /** Weapon slot base whose label changes with the active weapon set (`Weapon 1` / `Weapon 2`). */
  weaponBase?: WeaponSlotBase;
  /** Named cell in the equipment panel's `grid-template-areas`. */
  area: string;
  /** Rendered only when the build actually has an item in this slot. */
  optional?: boolean;
}

/**
 * Equipment panel laid out strictly on the user's scheme (439 × 398 px):
 * 12 tracks — two 2fr columns, eight 1fr half-columns (the middle four columns
 * are split in halves only for the charms) and two 2fr columns, 8 rows.
 * Weapon 1/2 are 2 × 4 on the sides, helmet 2 × 2, body 2 × 3, gloves/boots 2 × 2,
 * belt 2 × 1, amulet and rings 1 × 1 (Ring 3 above the left ring), flasks 2 × 1
 * on the bottom sides, charms in the six half-columns between them.
 */
const SLOT_LAYOUT: readonly SlotDef[] = [
  { key: 'weapon1', label: 'Weapon 1', weaponBase: 'Weapon 1', area: 'weapon1' },
  { key: 'weapon2', label: 'Weapon 2', weaponBase: 'Weapon 2', area: 'weapon2' },
  { key: 'helmet', label: 'Helmet', area: 'helmet' },
  { key: 'body', label: 'Body Armour', area: 'body' },
  { key: 'gloves', label: 'Gloves', area: 'gloves' },
  { key: 'boots', label: 'Boots', area: 'boots' },
  { key: 'amulet', label: 'Amulet', area: 'amulet' },
  { key: 'ring1', label: 'Ring 1', area: 'ring1' },
  { key: 'ring2', label: 'Ring 2', area: 'ring2' },
  { key: 'ring3', label: 'Ring 3', area: 'ring3', optional: true },
  { key: 'belt', label: 'Belt', area: 'belt' },
  { key: 'flask1', label: 'Flask 1', area: 'flask1' },
  { key: 'flask2', label: 'Flask 2', area: 'flask2' },
];

const CHARM_LAYOUT: readonly { key: string; label: ItemSlotName }[] = CHARM_SLOTS.map(
  (label, index) => ({ key: `charm${index + 1}`, label }),
);

interface WeaponSetGroup {
  key: string;
  label: string;
  modifier: string;
}

const WEAPON_SET_GROUPS: readonly WeaponSetGroup[] = [
  { key: 'left', label: 'Weapon set (left weapon)', modifier: 'left' },
  { key: 'right', label: 'Weapon set (right weapon)', modifier: 'right' },
];

@Component({
  selector: 'app-gear-tab',
  imports: [ItemSlot, ItemTooltip],
  templateUrl: './gear-tab.html',
  styleUrl: './gear-tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GearTab {
  protected readonly store = inject(BuildStore);

  /** Total number of weapon sets available in the build (at least 2). */
  protected readonly weaponSetCount = computed(() =>
    Math.max(2, this.store.build()?.weaponSetCount ?? 2),
  );

  /** 1-based weapon sets available in the build, in display order. */
  protected readonly weaponSets = computed(() =>
    Array.from({ length: this.weaponSetCount() }, (_, i) => i + 1),
  );

  protected readonly weaponSetGroups = WEAPON_SET_GROUPS;

  protected readonly hoveredItem = signal<ItemDto | null>(null);
  protected readonly pinnedItem = computed(() => this.store.selectedItem());

  /** Active weapon set, always starting at 1 for a newly loaded build and switchable locally. */
  protected readonly weaponSet = linkedSignal({
    source: () => this.store.build(),
    computation: () => 1,
  });

  private readonly itemsBySlot = computed(
    () => new Map((this.store.build()?.items ?? []).map((item) => [item.slot, item])),
  );

  protected readonly slots = computed(() => {
    const bySlot = this.itemsBySlot();
    const set = this.weaponSet();
    return SLOT_LAYOUT.flatMap((slot) => {
      const label = slot.weaponBase ? weaponSlotLabel(slot.weaponBase, set) : slot.label;
      const item = bySlot.get(label) ?? null;
      if (slot.optional && !item) return [];
      return [{ key: slot.key, label, area: slot.area, item }];
    });
  });

  /** Style for the weapon-set button mark: one vertical bar per set number. */
  protected setMarkStyle(set: number): Record<string, string> {
    return {
      width: `${Math.max(1, set) * 4 - 2}px`,
      background: 'repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 4px)',
    };
  }

  /** Charms with an item, in slot order (max 6; charms 4–6 wrap to the second row). */
  protected readonly charms = computed(() => {
    const bySlot = this.itemsBySlot();
    return CHARM_LAYOUT.flatMap((slot) => {
      const item = bySlot.get(slot.label);
      return item ? [{ key: slot.key, label: slot.label, item }] : [];
    });
  });

  /** Socketed jewels in socket order (each rendered as a 1×1 cell like a ring). */
  protected readonly jewels = computed(() => this.store.build()?.jewels ?? []);

  protected readonly detailItem = computed(() => this.pinnedItem() ?? this.hoveredItem());

  /** Bonded modifiers are shown only when they can work for this item in the current build. */
  protected readonly bondedModsActive = computed(() => {
    const build = this.store.build();
    const item = this.detailItem();
    return build !== null && item !== null && shouldShowBondedMods(item, build.passives);
  });

  /** Charms sit in the six half-columns: two half-columns per charm, three per row. */
  protected charmColumn(index: number): string {
    return `${(index % 3) * 2 + 1} / span 2`;
  }

  protected charmRow(index: number): number {
    return Math.floor(index / 3) + 1;
  }

  protected selectWeaponSet(set: number): void {
    if (this.weaponSet() === set) return;
    this.weaponSet.set(set);
    this.hoveredItem.set(null);
    const selected = this.store.selectedItem();
    if (selected && isWeaponSetSlot(selected.slot)) {
      this.store.selectItem(null);
    }
  }

  protected onHover(item: ItemDto | null): void {
    this.hoveredItem.set(item);
  }

  protected onActivate(item: ItemDto): void {
    const current = this.store.selectedItem();
    this.store.selectItem(current?.slot === item.slot ? null : item);
  }
}
