import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { GemDto } from '@poe2-twitch/shared';

@Component({
  selector: 'app-gem-tooltip',
  templateUrl: './gem-tooltip.html',
  styleUrl: './gem-tooltip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GemTooltip {
  readonly gem = input.required<GemDto>();
  readonly description = input<string | null>(null);
  readonly pinned = input(false);

  protected readonly typeLabel = computed(() => (this.gem().isSupport ? 'Support' : 'Skill'));
}
