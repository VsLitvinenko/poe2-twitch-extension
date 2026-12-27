import { signal } from '@angular/core';

/**
 * Tracks the last image URL that failed to load so a template can swap in a
 * first-letter / text placeholder instead of a broken image.
 */
export class IconFallback {
  private readonly failedUrl = signal<string | null>(null);

  isFailed(url: string | null | undefined): boolean {
    return !!url && this.failedUrl() === url;
  }

  onError(url: string | null | undefined): void {
    if (url) {
      this.failedUrl.set(url);
    }
  }
}
