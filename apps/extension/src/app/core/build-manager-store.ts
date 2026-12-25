import { Injectable, computed, effect, inject, signal } from '@angular/core';
import type { ChannelBuildDto, SaveBuildRequest } from '@poe2-twitch/shared';
import { BuildApiService, apiErrorMessage } from './build-api.service';
import { TwitchService } from './twitch.service';

/**
 * State of the channel Build Manager (Twitch Config view) and Live Config (dashboard view).
 * Both views share one store: the config view can edit builds, the live view can only switch the active one.
 */
@Injectable({ providedIn: 'root' })
export class BuildManagerStore {
  private readonly twitch = inject(TwitchService);
  private readonly api = inject(BuildApiService);

  readonly builds = signal<ChannelBuildDto[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly saving = signal(false);
  readonly actionError = signal<string | null>(null);
  /** Id of the build whose activation/deletion is in progress. */
  readonly pendingBuildId = signal<string | null>(null);

  readonly activeBuild = computed(() => this.builds().find((build) => build.isActive) ?? null);
  readonly hasBuilds = computed(() => this.builds().length > 0);

  private loadedForChannel: string | null = null;
  private loadRequestId = 0;

  constructor() {
    // Load once Twitch authorizes (channel + JWT are known), or immediately in dev mode.
    effect(() => {
      if (this.twitch.ready() && this.twitch.channelId()) {
        this.load();
      }
    });
  }

  /** Loads the channel builds once; `reload` forces a fresh request (and supersedes an in-flight one). */
  load(reload = false): void {
    const channelId = this.channelId();
    if (!channelId) {
      this.error.set('Channel is not available yet.');
      return;
    }
    if (!reload && this.loadedForChannel === channelId) return;
    const requestId = ++this.loadRequestId;
    this.loading.set(true);
    this.error.set(null);
    this.api.listBuilds(channelId, this.twitch.token()).subscribe({
      next: (response) => {
        this.builds.set(response.builds);
        this.loadedForChannel = channelId;
        this.loading.set(false);
        this.error.set(null);
      },
      error: (err: unknown) => {
        if (requestId !== this.loadRequestId) return;
        console.error('Failed to load channel builds', err);
        this.error.set(apiErrorMessage(err, 'Failed to load builds.'));
        this.loading.set(false);
      },
    });
  }

  reload(): void {
    this.load(true);
  }

  /** Creates a build; `onSaved` runs after a successful save, errors are exposed via `actionError`. */
  create(request: SaveBuildRequest, onSaved?: (build: ChannelBuildDto) => void): void {
    this.save(null, request, onSaved);
  }

  /** Replaces a build; `onSaved` runs after a successful save, errors are exposed via `actionError`. */
  update(buildId: string, request: SaveBuildRequest, onSaved?: (build: ChannelBuildDto) => void): void {
    this.save(buildId, request, onSaved);
  }

  remove(buildId: string): void {
    const channelId = this.channelId();
    if (!channelId || this.pendingBuildId()) return;
    this.pendingBuildId.set(buildId);
    this.actionError.set(null);
    this.api.deleteBuild(channelId, buildId, this.twitch.token()).subscribe({
      next: () => {
        this.pendingBuildId.set(null);
        this.reload();
      },
      error: (err: unknown) => {
        this.pendingBuildId.set(null);
        this.actionError.set(apiErrorMessage(err, 'Failed to delete the build.'));
      },
    });
  }

  activate(buildId: string): void {
    const channelId = this.channelId();
    if (!channelId || this.pendingBuildId()) return;
    this.pendingBuildId.set(buildId);
    this.actionError.set(null);
    this.api.activateBuild(channelId, buildId, this.twitch.token()).subscribe({
      next: (response) => {
        this.builds.set(response.builds);
        this.pendingBuildId.set(null);
      },
      error: (err: unknown) => {
        this.pendingBuildId.set(null);
        this.actionError.set(apiErrorMessage(err, 'Failed to switch the active build.'));
      },
    });
  }

  clearActionError(): void {
    this.actionError.set(null);
  }

  private channelId(): string | null {
    return this.twitch.channelId();
  }

  private save(
    buildId: string | null,
    request: SaveBuildRequest,
    onSaved?: (build: ChannelBuildDto) => void,
  ): void {
    const channelId = this.channelId();
    if (!channelId || this.saving()) return;
    this.saving.set(true);
    this.actionError.set(null);

    const token = this.twitch.token();
    const request$ = buildId
      ? this.api.updateBuild(channelId, buildId, request, token)
      : this.api.createBuild(channelId, request, token);
    request$.subscribe({
      next: (build) => {
        this.saving.set(false);
        this.reload();
        onSaved?.(build);
      },
      error: (err: unknown) => {
        this.actionError.set(apiErrorMessage(err, 'Failed to save the build.'));
        this.saving.set(false);
      },
    });
  }
}
