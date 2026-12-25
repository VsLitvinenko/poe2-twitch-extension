import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { BuildStore, type TabId } from '../../core/build-store';
import { characterIconUrl } from '../../core/character-icons';
import { TwitchService } from '../../core/twitch.service';
import { GearTab } from '../gear/gear-tab';
import { GemsTab } from '../gems/gems-tab';
import { PassivesTab } from '../passives/passives-tab';
import { StatsTab } from '../stats/stats-tab';

interface TabDef {
  id: TabId;
  label: string;
}

@Component({
  selector: 'app-build-panel',
  imports: [GearTab, GemsTab, PassivesTab, StatsTab],
  templateUrl: './build-panel.html',
  styleUrl: './build-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuildPanel {
  protected readonly store = inject(BuildStore);
  protected readonly twitch = inject(TwitchService);

  protected readonly characterIcon = computed(() => {
    const meta = this.store.meta();
    return meta ? characterIconUrl(meta.className, meta.ascendancy) : null;
  });

  protected readonly failedIcon = signal<string | null>(null);

  protected readonly tabs: readonly TabDef[] = [
    { id: 'gear', label: 'Gear' },
    { id: 'gems', label: 'Gems' },
    { id: 'passives', label: 'Passives' },
    { id: 'stats', label: 'Stats' },
  ];

  protected selectTab(tab: TabId): void {
    this.store.selectTab(tab);
  }

  protected close(): void {
    this.store.closePanel();
  }

  protected selectMockBuild(id: string): void {
    this.store.selectMockBuild(id);
  }

  protected onTabKeydown(event: KeyboardEvent, index: number): void {
    let next = -1;
    if (event.key === 'ArrowRight') next = (index + 1) % this.tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + this.tabs.length) % this.tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = this.tabs.length - 1;
    if (next < 0) return;
    event.preventDefault();
    const tab = this.tabs[next];
    if (tab) {
      this.selectTab(tab.id);
    }
  }
}
