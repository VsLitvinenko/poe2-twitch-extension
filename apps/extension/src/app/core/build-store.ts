import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ERROR_CODES, type BuildDto, type ItemDto, type StatDto } from '@poe2-twitch/shared';
import { MOCK_BUILDS, resolveInitialMockBuildId } from '../mock/mock-builds';
import { BuildApiService, apiErrorMessage, hasApiErrorCode } from './build-api.service';
import { GemDescriptionsService } from './gem-descriptions.service';
import { PassiveTreeService } from './passive-tree.service';
import { PobCodeService } from './pob-code.service';
import { TwitchService } from './twitch.service';

export type TabId = 'gear' | 'gems' | 'passives' | 'stats' | 'pob-code';

@Injectable({ providedIn: 'root' })
export class BuildStore {
  private readonly twitch = inject(TwitchService);
  private readonly api = inject(BuildApiService);
  private readonly gemDescriptions = inject(GemDescriptionsService);
  private readonly passiveTree = inject(PassiveTreeService);
  private readonly pobCode = inject(PobCodeService);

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
  /** The PoB Code tab is hidden until an automatic copy attempt fails. */
  readonly pobCodeTabVisible = signal(false);

  readonly meta = computed(() => this.build()?.meta ?? null);
  readonly stats = computed<StatDto[]>(() => this.build()?.stats ?? []);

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
          this.pobCode.reset();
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
        this.pobCode.reset();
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
    if (this.activeTab() === 'pob-code') {
      this.activeTab.set('gear');
    }
    this.pobCodeTabVisible.set(false);
    this.pobCode.clearFeedback();
  }

  selectTab(tab: TabId): void {
    if (tab === 'pob-code' && !this.pobCodeTabVisible()) return;
    this.activeTab.set(tab);
    this.selectedItem.set(null);
    if (tab === 'passives') {
      this.passiveTree.ensureLoaded(this.build()?.meta.treeVersion ?? '1_0');
    } else if (tab === 'gems') {
      this.gemDescriptions.ensureLoaded();
    }
  }

  /**
   * Copies the active build's PoB code from the header. On success the button briefly shows
   * "Copied"; on failure the PoB Code tab is revealed, opened and explains why.
   */
  async copyPobCode(): Promise<void> {
    if (this.pobCode.copying()) return;
    const copied = await this.pobCode.copy(this.mockMode());
    if (copied) return;
    const notice = this.pobCode.notice();
    if (notice) {
      this.pobCodeTabVisible.set(true);
      this.selectTab('pob-code');
    }
  }

  selectItem(item: ItemDto | null): void {
    this.selectedItem.set(item);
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
    if (version && version !== previousVersion) {
      this.passiveTree.reset();
      if (this.activeTab() === 'passives') this.passiveTree.ensureLoaded(version);
    }

    this.pobCode.reset();
    this.pobCodeTabVisible.set(false);
    if (this.activeTab() === 'pob-code') {
      this.activeTab.set('gear');
    }
    if (!this.mockMode()) {
      // Prefetch so the header Copy button can copy synchronously inside the click gesture.
      void this.pobCode.ensureLoaded();
    }
  }
}
