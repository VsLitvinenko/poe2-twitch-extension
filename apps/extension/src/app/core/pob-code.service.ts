import { Injectable, inject, signal } from '@angular/core';
import { map, throwError } from 'rxjs';
import { BuildApiService } from './build-api.service';
import { copyText } from './helpers/clipboard';
import { LazyAsset } from './helpers/lazy-asset';
import { TwitchService } from './twitch.service';

const CODE_KEY = 'active';

const COPY_FAILED_NOTICE =
  "Couldn't copy the PoB code automatically — it failed to load. Retry below, then copy it manually.";
const CLIPBOARD_BLOCKED_NOTICE =
  'Clipboard access is blocked inside Twitch — the code is already selected below, press Ctrl+C (⌘C on Mac).';
const MOCK_UNAVAILABLE_NOTICE = 'PoB code is unavailable for mock builds.';

/**
 * Loads and copies the raw PoB code of the active build.
 * The code is cached for the current build; `BuildStore` resets it when the build changes or is refreshed.
 */
@Injectable({ providedIn: 'root' })
export class PobCodeService {
  private readonly api = inject(BuildApiService);
  private readonly twitch = inject(TwitchService);

  private readonly asset = new LazyAsset<string>('Failed to load the PoB code.');

  readonly code = this.asset.value;
  readonly loading = this.asset.loading;
  readonly error = this.asset.error;

  /** True while an automatic copy attempt is in flight. */
  readonly copying = signal(false);
  /** True for a short while after a successful copy. */
  readonly copied = signal(false);
  /** Explains why an automatic copy failed; shown as a banner on the PoB Code tab. */
  readonly notice = signal<string | null>(null);

  private copiedTimer: ReturnType<typeof setTimeout> | null = null;

  /** Loads the code once for the current build. Concurrent calls share the pending request. */
  ensureLoaded(): Promise<void> {
    return this.asset.ensureLoaded(CODE_KEY, () => {
      const channelId = this.twitch.channelId();
      if (!channelId) {
        return throwError(() => new Error('Channel is not available yet.'));
      }
      return this.api
        .getActiveBuildCode(channelId, this.twitch.token())
        .pipe(map((response) => response.code));
    });
  }

  /** Retries loading after a failed load (PoB Code tab error state). */
  retry(): Promise<void> {
    this.notice.set(null);
    return this.ensureLoaded();
  }

  /**
   * Attempts to copy the active build's PoB code automatically.
   * Returns true on success; on failure stores the reason in `notice` and returns false.
   */
  async copy(mock = false): Promise<boolean> {
    if (this.copying()) return false;
    this.clearCopied();
    this.notice.set(null);

    if (mock) {
      this.notice.set(MOCK_UNAVAILABLE_NOTICE);
      return false;
    }

    this.copying.set(true);
    try {
      await this.ensureLoaded();
      const code = this.code();
      if (code === null) {
        this.notice.set(COPY_FAILED_NOTICE);
        return false;
      }

      if (await copyText(code)) {
        this.markCopied();
        return true;
      }

      this.notice.set(CLIPBOARD_BLOCKED_NOTICE);
      return false;
    } finally {
      this.copying.set(false);
    }
  }

  /** Clears transient copy feedback (e.g. when the panel closes) without dropping the cached code. */
  clearFeedback(): void {
    this.clearCopied();
    this.notice.set(null);
  }

  /** Drops the cached code, copy feedback and ignores any in-flight response. */
  reset(): void {
    this.asset.reset();
    this.clearFeedback();
  }

  private markCopied(): void {
    this.clearCopied();
    this.copied.set(true);
    this.copiedTimer = setTimeout(() => {
      this.copied.set(false);
      this.copiedTimer = null;
    }, 2000);
  }

  private clearCopied(): void {
    if (this.copiedTimer !== null) {
      clearTimeout(this.copiedTimer);
      this.copiedTimer = null;
    }
    this.copied.set(false);
  }
}
