import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { TreeDataDto } from '@poe2-twitch/shared';
import { type Observable } from 'rxjs';
import { BuildApiService } from './build-api.service';
import { LazyAsset } from './helpers/lazy-asset';
import { TwitchService } from './twitch.service';

/**
 * Lazily loads the passive tree JSON: the EBS endpoint in Twitch, the bundled static asset
 * (`public/tree/<version>.json`, same mechanism as `GemDescriptionsService`) in dev/mock mode.
 * The tree is cached per version; a failed load can be retried from the Passives tab.
 */
@Injectable({ providedIn: 'root' })
export class PassiveTreeService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(BuildApiService);
  private readonly twitch = inject(TwitchService);

  private readonly asset = new LazyAsset<TreeDataDto>('Failed to load the passive tree.');
  private requestedVersion: string | null = null;

  readonly tree = this.asset.value;
  readonly loading = this.asset.loading;
  readonly error = this.asset.error;

  /** Loads the tree once per version. Concurrent calls share the pending request. */
  ensureLoaded(version: string): void {
    this.requestedVersion = version;
    this.asset.ensureLoaded(version, () => this.fetchTree(version));
  }

  /** Retries the latest load (Passives tab error state). */
  retry(): void {
    if (this.requestedVersion) {
      this.ensureLoaded(this.requestedVersion);
    }
  }

  /** Drops the cached tree, e.g. when the active build switches to another tree version. */
  reset(): void {
    this.requestedVersion = null;
    this.asset.reset();
  }

  private fetchTree(version: string): Observable<TreeDataDto> {
    return this.twitch.mode() === 'dev'
      ? this.http.get<TreeDataDto>(`tree/${encodeURIComponent(version)}.json`)
      : this.api.getTree(version, this.twitch.token());
  }
}
