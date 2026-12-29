import { Injectable, inject } from '@angular/core';
import { map, throwError } from 'rxjs';
import { BuildApiService } from './build-api.service';
import { LazyAsset } from './helpers/lazy-asset';
import { TwitchService } from './twitch.service';

const CODE_KEY = 'active';

/**
 * Lazily loads the raw PoB code of the active build from the EBS.
 * Cached for the current build; `BuildStore` resets it when the build changes or is refreshed.
 */
@Injectable({ providedIn: 'root' })
export class PobCodeService {
  private readonly api = inject(BuildApiService);
  private readonly twitch = inject(TwitchService);

  private readonly asset = new LazyAsset<string>('Failed to load the PoB code.');

  readonly code = this.asset.value;
  readonly loading = this.asset.loading;
  readonly error = this.asset.error;

  /** Loads the code once for the current build. Concurrent calls share the pending request. */
  ensureLoaded(): void {
    this.asset.ensureLoaded(CODE_KEY, () => {
      const channelId = this.twitch.channelId();
      if (!channelId) {
        return throwError(() => new Error('Channel is not available yet.'));
      }
      return this.api
        .getActiveBuildCode(channelId, this.twitch.token())
        .pipe(map((response) => response.code));
    });
  }

  retry(): void {
    this.ensureLoaded();
  }

  /** Drops the cached code and ignores any in-flight response. */
  reset(): void {
    this.asset.reset();
  }
}
