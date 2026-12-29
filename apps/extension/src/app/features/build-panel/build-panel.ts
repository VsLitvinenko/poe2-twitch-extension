import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject } from '@angular/core';
import { BuildStore, type TabId } from '../../core/build-store';
import { IconFallback } from '../../core/helpers/icon-fallback';
import { PobCodeService } from '../../core/pob-code.service';
import { TwitchService } from '../../core/twitch.service';
import { GearTab } from '../gear/gear-tab';
import { GemsTab } from '../gems/gems-tab';
import { PassivesTab } from '../passives/passives-tab';
import { PobCodeTab } from '../pob-code/pob-code-tab';
import { StatsTab } from '../stats/stats-tab';

interface TabDef {
  id: TabId;
  label: string;
}

@Component({
  selector: 'app-build-panel',
  imports: [GearTab, GemsTab, PassivesTab, PobCodeTab, StatsTab],
  templateUrl: './build-panel.html',
  styleUrl: './build-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuildPanel {
  protected readonly store = inject(BuildStore);
  protected readonly pobCode = inject(PobCodeService);
  protected readonly twitch = inject(TwitchService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly characterIcon = computed(() => this.store.meta()?.iconUrl ?? null);

  protected readonly iconFallback = new IconFallback();

  private readonly allTabs: readonly TabDef[] = [
    { id: 'gear', label: 'Gear' },
    { id: 'gems', label: 'Gems' },
    { id: 'passives', label: 'Passives' },
    { id: 'stats', label: 'Stats' },
    { id: 'pob-code', label: 'PoB Code' },
  ];

  protected readonly tabs = computed<readonly TabDef[]>(() =>
    this.store.pobCodeTabVisible()
      ? this.allTabs
      : this.allTabs.filter((tab) => tab.id !== 'pob-code'),
  );

  protected selectTab(tab: TabId): void {
    this.store.selectTab(tab);
  }

  protected copyPobCode(): void {
    void this.store.copyPobCode();
  }

  protected close(): void {
    this.store.closePanel();
  }

  @HostListener('document:pointerdown', ['$event'])
  protected onDocumentPointerDown(event: PointerEvent): void {
    const target = event.target;
    if (target instanceof Node && !this.host.nativeElement.contains(target)) {
      this.close();
    }
  }

  protected selectMockBuild(id: string): void {
    this.store.selectMockBuild(id);
  }

  protected refresh(): void {
    this.store.refresh();
  }

  protected onTabKeydown(event: KeyboardEvent, index: number): void {
    const tabs = this.tabs();
    let next = -1;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    event.preventDefault();
    const tab = tabs[next];
    if (tab) {
      this.selectTab(tab.id);
    }
  }
}
