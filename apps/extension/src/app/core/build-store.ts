import { Injectable, computed, inject, signal } from '@angular/core';
import type { BuildDto, ItemDto, StatDto, TreeDataDto } from '@poe2-twitch/shared';
import { MOCK_BUILDS, resolveInitialMockBuildId } from '../mock/mock-builds';
import { BuildApiService } from './build-api.service';
import { TwitchService } from './twitch.service';

export type TabId = 'gear' | 'gems' | 'passives' | 'stats';

@Injectable({ providedIn: 'root' })
export class BuildStore {
  private readonly twitch = inject(TwitchService);
  private readonly api = inject(BuildApiService);

  readonly build = signal<BuildDto | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly activeTab = signal<TabId>('gear');
  readonly panelOpen = signal(false);
  readonly selectedItem = signal<ItemDto | null>(null);
  readonly mockBuilds = MOCK_BUILDS;
  readonly mockBuildId = signal<string>(
    resolveInitialMockBuildId(typeof window !== 'undefined' ? window.location.search : ''),
  );

  readonly tree = signal<TreeDataDto | null>(null);
  readonly treeLoading = signal(false);
  readonly treeError = signal<string | null>(null);

  readonly meta = computed(() => this.build()?.meta ?? null);
  readonly stats = computed<StatDto[]>(() => this.build()?.stats ?? []);

  private treeRequest: Promise<void> | null = null;

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    // M5 will fetch the channel build from the EBS. Until then the mock DTO (from a real PoB export) is used.
    const mock = MOCK_BUILDS.find((item) => item.id === this.mockBuildId()) ?? MOCK_BUILDS[0]!;
    this.build.set(mock.build);
    this.loading.set(false);
  }

  selectMockBuild(id: string): void {
    if (this.mockBuildId() === id) return;
    this.mockBuildId.set(id);
    this.selectedItem.set(null);
    this.load();
    const version = this.build()?.meta.treeVersion;
    if (this.tree() && version && version !== this.tree()?.version) {
      this.tree.set(null);
      this.treeRequest = null;
      if (this.activeTab() === 'passives') this.ensureTreeLoaded();
    }
  }

  openPanel(): void {
    this.panelOpen.set(true);
  }

  closePanel(): void {
    this.panelOpen.set(false);
    this.selectedItem.set(null);
  }

  selectTab(tab: TabId): void {
    this.activeTab.set(tab);
    this.selectedItem.set(null);
    if (tab === 'passives') {
      this.ensureTreeLoaded();
    }
  }

  selectItem(item: ItemDto | null): void {
    this.selectedItem.set(item);
  }

  /** Lazily loads the passive tree data once (bundled asset in mock mode, EBS in M5). */
  ensureTreeLoaded(): void {
    if (this.tree() || this.treeRequest) {
      return;
    }
    const version = this.build()?.meta.treeVersion ?? '1_0';
    this.treeLoading.set(true);
    this.treeError.set(null);
    this.treeRequest = new Promise<void>((resolve) => {
      this.api.getTree(version, this.twitch.token()).subscribe({
        next: (tree) => {
          this.tree.set(tree);
          this.treeLoading.set(false);
          resolve();
        },
        error: (err: unknown) => {
          console.error('Failed to load passive tree', err);
          this.treeError.set('Failed to load the passive tree.');
          this.treeLoading.set(false);
          this.treeRequest = null;
          resolve();
        },
      });
    });
  }
}
