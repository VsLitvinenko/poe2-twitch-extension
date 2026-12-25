import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import type { ItemDto } from '@poe2-twitch/shared';
import { BuildStore } from '../../core/build-store';
import { ItemSlot } from './item-slot';
import { ItemTooltip } from './item-tooltip';

type WeaponSet = 1 | 2;

interface SlotDef {
  /** Stable key for tracking (the label changes with the active weapon set). */
  key: string;
  /** PoB slot label used to look up the item. */
  label: string;
  /** PoB slot label shown when weapon set 2 is active (weapon slots only). */
  set2Label?: string;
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
  { key: 'weapon1', label: 'Weapon 1', set2Label: 'Weapon 1 Swap', area: 'weapon1' },
  { key: 'weapon2', label: 'Weapon 2', set2Label: 'Weapon 2 Swap', area: 'weapon2' },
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

const CHARM_SLOTS: readonly { key: string; label: string }[] = [
  { key: 'charm1', label: 'Charm 1' },
  { key: 'charm2', label: 'Charm 2' },
  { key: 'charm3', label: 'Charm 3' },
  { key: 'charm4', label: 'Charm 4' },
  { key: 'charm5', label: 'Charm 5' },
  { key: 'charm6', label: 'Charm 6' },
];

const WEAPON_SLOTS = new Set(['Weapon 1', 'Weapon 1 Swap', 'Weapon 2', 'Weapon 2 Swap']);

@Component({
  selector: 'app-gear-tab',
  imports: [ItemSlot, ItemTooltip],
  templateUrl: './gear-tab.html',
  styleUrl: './gear-tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GearTab {
  protected readonly store = inject(BuildStore);

  protected readonly weaponSets: readonly WeaponSet[] = [1, 2];

  protected readonly hoveredItem = signal<ItemDto | null>(null);
  protected readonly pinnedItem = computed(() => this.store.selectedItem());

  /** Active weapon set, initialised from the build and switchable locally (Weapon 1/2 ↔ Swap). */
  protected readonly weaponSet = linkedSignal<WeaponSet>(() =>
    this.store.build()?.weaponSet === 2 ? 2 : 1,
  );

  protected readonly slots = computed(() => {
    const items = this.store.build()?.items ?? [];
    const bySlot = new Map(items.map((item) => [item.slot, item]));
    const set = this.weaponSet();
    return SLOT_LAYOUT.flatMap((slot) => {
      const label = set === 2 && slot.set2Label ? slot.set2Label : slot.label;
      const item = bySlot.get(label) ?? null;
      if (slot.optional && !item) return [];
      return [{ key: slot.key, label, area: slot.area, item }];
    });
  });

  /** Charms with an item, in slot order (max 6; charms 4–6 wrap to the second row). */
  protected readonly charms = computed(() => {
    const items = this.store.build()?.items ?? [];
    const bySlot = new Map(items.map((item) => [item.slot, item]));
    return CHARM_SLOTS.flatMap((slot) => {
      const item = bySlot.get(slot.label);
      return item ? [{ key: slot.key, label: slot.label, item }] : [];
    });
  });

  /** Socketed jewels in socket order (each rendered as a 1×1 cell like a ring). */
  protected readonly jewels = computed(() => this.store.build()?.jewels ?? []);

  protected readonly detailItem = computed(() => this.pinnedItem() ?? this.hoveredItem());

  /** Charms sit in the six half-columns: two half-columns per charm, three per row. */
  protected charmColumn(index: number): string {
    return `${(index % 3) * 2 + 1} / span 2`;
  }

  protected charmRow(index: number): number {
    return Math.floor(index / 3) + 1;
  }

  protected selectWeaponSet(set: WeaponSet): void {
    if (this.weaponSet() === set) return;
    this.weaponSet.set(set);
    this.hoveredItem.set(null);
    const selected = this.store.selectedItem();
    if (selected && WEAPON_SLOTS.has(selected.slot)) {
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
