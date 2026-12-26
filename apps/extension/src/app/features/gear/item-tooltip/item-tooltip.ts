import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ItemDto } from '@poe2-twitch/shared';
import { rarityClass, rarityLabel } from '../../../core/build-format';

@Component({
  selector: 'app-item-tooltip',
  templateUrl: './item-tooltip.html',
  styleUrl: './item-tooltip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemTooltip {
  readonly item = input.required<ItemDto>();
  readonly pinned = input(false);

  protected readonly rarityClass = rarityClass;
  protected readonly rarityLabel = rarityLabel;

  protected readonly isUnique = computed(() => this.item().rarity === 'UNIQUE');
  protected readonly isMagicOrRare = computed(
    () => this.item().rarity === 'MAGIC' || this.item().rarity === 'RARE',
  );

  protected readonly flags = computed(() => {
    const item = this.item();
    const flags: string[] = [];
    if (item.corrupted) flags.push('Corrupted');
    if (item.twiceCorrupted) flags.push('Twice Corrupted');
    if (item.mirrored) flags.push('Mirrored');
    // if (item.crafted) flags.push('Crafted');
    return flags;
  });

  protected readonly showBaseLine = computed(() => {
    const item = this.item();
    return item.rarity === 'UNIQUE' || item.rarity === 'RARE' || item.rarity === 'NORMAL';
  });
}
