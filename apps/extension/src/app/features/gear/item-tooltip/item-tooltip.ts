import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ItemDto, ItemModDto, ItemModFlag } from '@poe2-twitch/shared';
import { rarityClass, rarityLabel } from '../../../core/build-format';

const FLAG_LABELS: Record<ItemModFlag, string> = {
  fractured: 'Fractured',
  desecrated: 'Desecrated',
  crafted: 'Crafted',
  custom: 'Custom',
  enchant: 'Enchant',
  rune: 'Rune',
};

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

  protected flagLabel(flag: ItemModFlag): string {
    return FLAG_LABELS[flag];
  }

  protected flagInitial(flag: ItemModFlag): string {
    return FLAG_LABELS[flag].charAt(0);
  }

  protected modClass(mod: ItemModDto): string {
    const modifiers = mod.flags.map((flag) => `tip__mod--${flag}`);
    return ['tip__mod', ...modifiers].join(' ');
  }

  protected modTitle(mod: ItemModDto): string | null {
    if (mod.kind === 'prefix') return 'Prefix modifier';
    if (mod.kind === 'suffix') return 'Suffix modifier';
    return null;
  }
}
