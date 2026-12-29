import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ITEM_MOD_FLAG_LABELS,
  isBondedMod,
  type ItemDto,
  type ItemModDto,
  type ItemModFlag,
} from '@poe2-twitch/shared';
import { rarityClass, rarityLabel } from '../../../core/helpers/build-format';

@Component({
  selector: 'app-item-tooltip',
  templateUrl: './item-tooltip.html',
  styleUrl: './item-tooltip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemTooltip {
  readonly item = input.required<ItemDto>();
  readonly pinned = input(false);
  readonly bondedModsActive = input(false);

  protected readonly rarityClass = rarityClass;
  protected readonly rarityLabel = rarityLabel;

  protected readonly isUnique = computed(() => this.item().rarity === 'UNIQUE');

  /** Implicit and explicit mod sections rendered by one shared template block. */
  protected readonly modSections = computed(() => {
    const item = this.item();
    const uniqueClass = this.isUnique() ? ' tip__explicits--unique' : '';
    const visibleMods = (mods: readonly ItemModDto[]): ItemModDto[] =>
      this.bondedModsActive() ? [...mods] : mods.filter((mod) => !isBondedMod(mod));
    return [
      { id: 'implicits', cssClass: 'tip__section tip__implicits', mods: visibleMods(item.implicits) },
      { id: 'explicits', cssClass: `tip__section tip__explicits${uniqueClass}`, mods: visibleMods(item.explicits) },
    ].filter((section) => section.mods.length > 0);
  });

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
    return ITEM_MOD_FLAG_LABELS[flag];
  }

  protected flagInitial(flag: ItemModFlag): string {
    return ITEM_MOD_FLAG_LABELS[flag].charAt(0);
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
