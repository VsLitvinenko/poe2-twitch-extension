import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ERROR_CODES, type BuildDto, type ItemDto, type StatDto, type TreeDataDto } from '@poe2-twitch/shared';
import { MOCK_BUILDS, resolveInitialMockBuildId } from '../mock/mock-builds';
import { BuildApiService, apiErrorMessage, hasApiErrorCode } from './build-api.service';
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
  /** Dev only: `?mock=<id|number>` forces mock builds instead of the EBS. */
  readonly forceMock = signal(
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('mock'),
  );
  /** True when the current build comes from `MOCK_BUILDS` (no EBS request was made). */
  readonly mockMode = signal(false);

  readonly tree = signal<TreeDataDto | null>(null);
  readonly treeLoading = signal(false);
  readonly treeError = signal<string | null>(null);

  readonly meta = computed(() => this.build()?.meta ?? null);
  readonly stats = computed<StatDto[]>(() => this.build()?.stats ?? []);

  private treeRequest: Promise<void> | null = null;
  private loadRequestId = 0;

  constructor() {
    // Load once Twitch authorizes (channel + JWT are known), or immediately in dev mode.
    effect(() => {
      if (this.twitch.ready() && this.twitch.channelId()) {
        this.load();
      }
    });
  }

  /**
   * Loads the active build of the channel from the EBS.
   * In dev mode a mock build is used when `?mock=` is set or the EBS cannot be reached;
   * an explicit `NO_BUILD` answer from the EBS is shown as an empty state.
   */
  load(): void {
    const requestId = ++this.loadRequestId;
    this.loading.set(true);
    this.error.set(null);

    if (this.twitch.mode() === 'dev' && this.forceMock()) {
      this.applyMockBuild();
      return;
    }

    const channelId = this.twitch.channelId();
    if (!channelId) {
      this.loading.set(false);
      this.build.set(null);
      this.error.set('Channel is not available yet.');
      return;
    }

    this.api.getActiveBuild(channelId, this.twitch.token()).subscribe({
      next: (build) => {
        if (requestId !== this.loadRequestId) return;
        this.mockMode.set(false);
        this.applyBuild(build);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        if (requestId !== this.loadRequestId) return;
        if (hasApiErrorCode(err, ERROR_CODES.NO_BUILD)) {
          this.mockMode.set(false);
          this.build.set(null);
          this.loading.set(false);
          return;
        }
        if (this.twitch.mode() === 'dev') {
          // Local dev without a running EBS: fall back to the bundled mock builds
          // unless a real build was already loaded (a manual Refresh keeps the error visible).
          if (this.mockMode() || !this.build()) {
            this.applyMockBuild();
            return;
          }
        }
        console.error('Failed to load the active build', err);
        this.build.set(null);
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, 'Failed to load the build.'));
      },
    });
  }

  /** Reloads the active build on user request. */
  refresh(): void {
    this.load();
  }

  selectMockBuild(id: string): void {
    if (this.mockBuildId() === id) return;
    this.mockBuildId.set(id);
    this.forceMock.set(true);
    this.loading.set(true);
    this.error.set(null);
    this.applyMockBuild();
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

  /** Lazily loads the passive tree data once (bundled asset in mock mode, EBS otherwise). */
  ensureTreeLoaded(): void {
    if (this.tree() || this.treeRequest) {
      return;
    }
    const version = this.build()?.meta.treeVersion ?? '1_0';
    const useStaticAsset = this.mockMode() || this.twitch.mode() === 'dev';
    this.treeLoading.set(true);
    this.treeError.set(null);
    this.treeRequest = new Promise<void>((resolve) => {
      this.api.getTree(version, this.twitch.token(), useStaticAsset).subscribe({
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

  private applyMockBuild(): void {
    const mock = MOCK_BUILDS.find((item) => item.id === this.mockBuildId()) ?? MOCK_BUILDS[0]!;
    this.mockMode.set(true);
    this.applyBuild(mock.build);
    this.loading.set(false);
  }

  private applyBuild(build: BuildDto): void {
    const previousVersion = this.build()?.meta.treeVersion;
    this.build.set(build);
    this.selectedItem.set(null);
    const version = build.meta.treeVersion;
    if (this.tree() && version && version !== previousVersion) {
      this.tree.set(null);
      this.treeRequest = null;
      if (this.activeTab() === 'passives') this.ensureTreeLoaded();
    }
  }
}
