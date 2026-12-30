import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export interface TwitchAuth {
  token: string;
  channelId: string;
  userId: string;
  clientId?: string;
  helixToken?: string;
}

export interface TwitchContext {
  mode?: string;
  [key: string]: unknown;
}

interface TwitchExtApi {
  onAuthorized(callback: (auth: TwitchAuth) => void): void;
  onVisibilityChanged(callback: (visible: boolean) => void): void;
  onContext(callback: (context: TwitchContext, delta?: unknown) => void): void;
}

declare global {
  interface Window {
    Twitch?: { ext?: TwitchExtApi };
  }
}

const DEV_CHANNEL_ID = 'dev';
const AUTH_TIMEOUT_MS = 1500;

/** Extension view: viewer overlay, broadcaster config (Build Manager) or live config (dashboard). */
export type ExtensionView = 'overlay' | 'config' | 'dashboard';

function viewFromQuery(search: string): ExtensionView {
  const requested = new URLSearchParams(search).get('view');
  if (requested === 'config' || requested === 'dashboard' || requested === 'overlay') {
    return requested;
  }
  return 'overlay';
}

/**
 * Thin wrapper around the Twitch Extension helper (`window.Twitch.ext`).
 * Outside Twitch (plain `ng serve`, or if the helper never authorizes) it falls back to dev mode
 * in non-production builds only.
 */
@Injectable({ providedIn: 'root' })
export class TwitchService {
  private readonly destroyRef = inject(DestroyRef);

  readonly mode = signal<'twitch' | 'dev' | 'none'>(environment.production ? 'none' : 'dev');
  readonly authorized = signal(false);
  readonly channelId = signal<string | null>(null);
  readonly token = signal<string | null>(null);
  readonly userId = signal<string | null>(null);
  readonly visible = signal(true);
  readonly contextMode = signal<'viewer' | 'config' | 'dashboard'>('viewer');
  readonly ready = signal(false);
  /** Dev mode only: `?view=overlay|config|dashboard` (defaults to `overlay`). */
  readonly devView = signal<ExtensionView>(
    viewFromQuery(typeof window !== 'undefined' ? window.location.search : ''),
  );
  readonly isViewer = computed(() => this.contextMode() === 'viewer');
  /** Effective view: Twitch context mode, or the dev query parameter outside Twitch. */
  readonly view = computed<ExtensionView>(() => {
    if (this.mode() === 'dev') return this.devView();
    switch (this.contextMode()) {
      case 'config':
        return 'config';
      case 'dashboard':
        return 'dashboard';
      default:
        return 'overlay';
    }
  });

  constructor() {
    const ext = typeof window !== 'undefined' ? window.Twitch?.ext : undefined;
    if (!ext) {
      this.enterDevMode();
      return;
    }

    const timer = setTimeout(() => {
      if (!this.authorized()) {
        this.enterDevMode();
      }
    }, AUTH_TIMEOUT_MS);
    this.destroyRef.onDestroy(() => clearTimeout(timer));

    try {
      ext.onAuthorized((auth) => {
        clearTimeout(timer);
        this.authorized.set(true);
        this.mode.set('twitch');
        this.channelId.set(auth.channelId);
        this.token.set(auth.token);
        this.userId.set(auth.userId);
        this.ready.set(true);
      });
      ext.onVisibilityChanged((visible) => this.visible.set(visible));
      ext.onContext((context) => {
        const mode = context.mode === 'config' || context.mode === 'dashboard' ? context.mode : 'viewer';
        this.contextMode.set(mode);
      });
    } catch (err) {
      console.error('Twitch helper initialization failed', err);
      this.enterDevMode();
    }
  }

  private enterDevMode(): void {
    if (environment.production) {
      console.error('Twitch extension helper is unavailable; dev mode is disabled in production.');
      return;
    }
    this.mode.set('dev');
    this.channelId.set(DEV_CHANNEL_ID);
    this.ready.set(true);
  }
}
