import { signal, type Signal } from '@angular/core';
import { type Observable } from 'rxjs';

/**
 * Lazily loads a static asset once per key. Exposes loading/error signals, shares the
 * pending request between concurrent callers and lets a failed load be retried.
 */
export class LazyAsset<T> {
  private readonly state = signal<T | null>(null);
  readonly value: Signal<T | null> = this.state.asReadonly();
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private request: Promise<void> | null = null;
  private loadedKey: string | null = null;
  private generation = 0;

  constructor(private readonly failureMessage: string) {}

  /** Loads the asset once per key. Concurrent calls share the pending request. */
  ensureLoaded(key: string, source: () => Observable<T>): Promise<void> {
    if (this.request) {
      return this.request;
    }
    if (this.state() !== null && this.loadedKey === key) {
      return Promise.resolve();
    }
    const generation = ++this.generation;
    this.loading.set(true);
    this.error.set(null);
    this.request = new Promise<void>((resolve) => {
      source().subscribe({
        next: (value) => {
          if (generation === this.generation) {
            this.state.set(value);
            this.loadedKey = key;
            this.loading.set(false);
            this.request = null;
          }
          resolve();
        },
        error: () => {
          if (generation === this.generation) {
            this.error.set(this.failureMessage);
            this.loading.set(false);
            this.request = null;
          }
          resolve();
        },
      });
    });
    return this.request;
  }

  /** Drops the cached value and ignores any in-flight response. */
  reset(): void {
    this.generation++;
    this.request = null;
    this.loadedKey = null;
    this.state.set(null);
    this.error.set(null);
    this.loading.set(false);
  }
}
