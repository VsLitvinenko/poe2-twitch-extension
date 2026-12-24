import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { ItemDto } from '@poe2-twitch/shared';
import { BuildStore } from '../../core/build-store';
import { ItemSlot } from './item-slot';
import { ItemTooltip } from './item-tooltip';

interface SlotDef {
  label: string;
  area: string;
}

const SLOT_LAYOUT: readonly SlotDef[] = [
  { label: 'Weapon 1', area: 'weapon' },
  { label: 'Weapon 1 Swap', area: 'swap' },
  { label: 'Helmet', area: 'helmet' },
  { label: 'Body Armour', area: 'body' },
  { label: 'Gloves', area: 'gloves' },
  { label: 'Boots', area: 'boots' },
  { label: 'Amulet', area: 'amulet' },
  { label: 'Ring 1', area: 'ring1' },
  { label: 'Ring 2', area: 'ring2' },
  { label: 'Belt', area: 'belt' },
  { label: 'Charm 1', area: 'charm1' },
  { label: 'Charm 2', area: 'charm2' },
  { label: 'Charm 3', area: 'charm3' },
  { label: 'Flask 1', area: 'flask' },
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

  protected readonly hoveredItem = signal<ItemDto | null>(null);
  protected readonly pinnedItem = computed(() => this.store.selectedItem());

  protected readonly slots = computed(() => {
    const items = this.store.build()?.items ?? [];
    const bySlot = new Map(items.map((item) => [item.slot, item]));
    return SLOT_LAYOUT.map((slot) => ({
      label: slot.label,
      area: slot.area,
      item: bySlot.get(slot.label) ?? null,
    }));
  });

  protected readonly detailItem = computed(() => this.pinnedItem() ?? this.hoveredItem());

  protected onHover(item: ItemDto | null): void {
    this.hoveredItem.set(item);
  }

  protected onActivate(item: ItemDto): void {
    const current = this.store.selectedItem();
    this.store.selectItem(current?.slot === item.slot ? null : item);
  }
}
