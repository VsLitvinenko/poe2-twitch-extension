import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import type { TreeDataDto } from '@poe2-twitch/shared';
import { BuildApiService } from './build-api.service';

/**
 * Lazily loads the passive tree JSON: the EBS endpoint in Twitch, the bundled static asset
 * (`public/tree/<version>.json`, same mechanism as `GemDescriptionsService`) in dev/mock mode.
 * The tree is cached per version; a failed load can be retried from the Passives tab.
 */
@Injectable({ providedIn: 'root' })
export class PassiveTreeService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(BuildApiService);

  readonly tree = signal<TreeDataDto | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private request: Promise<void> | null = null;
  private requestId = 0;
  private loadedVersion: string | null = null;
  private lastRequest: { version: string; jwt: string | null; useStaticAsset: boolean } | null =
    null;

  /** Loads the tree once per version. Concurrent calls share the pending request. */
  ensureLoaded(version: string, jwt: string | null, useStaticAsset: boolean): void {
    this.lastRequest = { version, jwt, useStaticAsset };
    if (this.request || (this.tree() && this.loadedVersion === version)) {
      return;
    }
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.request = new Promise<void>((resolve) => {
      const source = useStaticAsset
        ? this.http.get<TreeDataDto>(`tree/${encodeURIComponent(version)}.json`)
        : this.api.getTree(version, jwt);
      source.subscribe({
        next: (tree) => {
          if (requestId === this.requestId) {
            this.tree.set(tree);
            this.loadedVersion = version;
            this.loading.set(false);
            this.request = null;
          }
          resolve();
        },
        error: () => {
          if (requestId === this.requestId) {
            this.error.set('Failed to load the passive tree.');
            this.loading.set(false);
            this.request = null;
          }
          resolve();
        },
      });
    });
  }

  /** Retries the latest load (Passives tab error state). */
  retry(): void {
    const last = this.lastRequest;
    if (last) {
      this.ensureLoaded(last.version, last.jwt, last.useStaticAsset);
    }
  }

  /** Drops the cached tree, e.g. when the active build switches to another tree version. */
  reset(): void {
    this.requestId++;
    this.request = null;
    this.loadedVersion = null;
    this.lastRequest = null;
    this.tree.set(null);
    this.error.set(null);
    this.loading.set(false);
  }
}
