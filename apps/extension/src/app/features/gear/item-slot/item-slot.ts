import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { ItemDto } from '@poe2-twitch/shared';
import { rarityClass, rarityLabel } from '../../../core/helpers/build-format';
import { IconFallback } from '../../../core/helpers/icon-fallback';

@Component({
  selector: 'app-item-slot',
  templateUrl: './item-slot.html',
  styleUrl: './item-slot.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemSlot {
  readonly slotLabel = input.required<string>();
  readonly item = input<ItemDto | null>(null);
  readonly active = input(false);
  readonly pinned = input(false);

  readonly hoverChange = output<ItemDto | null>();
  readonly activate = output<ItemDto>();

  protected readonly iconFallback = new IconFallback();
  protected readonly rarityClass = rarityClass;
  protected readonly rarityLabel = rarityLabel;

  protected onEnter(): void {
    const item = this.item();
    if (item) {
      this.hoverChange.emit(item);
    }
  }

  protected onLeave(): void {
    this.hoverChange.emit(null);
  }

  protected onClick(): void {
    const item = this.item();
    if (item) {
      this.activate.emit(item);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.onClick();
    }
  }
}
