import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { MAX_POB_CODE_BYTES, normalizePoeNinjaBuildUrl } from '@poe2-twitch/shared';
import { environment } from '../../../../environments/environment';

const POE_NINJA_ORIGIN = 'https://poe.ninja';
const SYNC_MESSAGE_TYPE = 'poe2-twitch-sync';
const SYNC_HASH_PARAM = 'poe2-twitch-sync';
const SYNC_TIMEOUT_MS = 120_000;
const POPUP_POLL_MS = 500;
const BASE64URL_RE = /^[A-Za-z0-9_-]+={0,2}$/;

type SyncStatusKind = 'pending' | 'success' | 'error';

interface SyncStatus {
  kind: SyncStatusKind;
  title: string;
  details: string[];
}

interface PendingSync {
  nonce: string;
  popup: Window;
  targetOrigin: string;
  timeoutId: number;
  pollId: number;
}

/** Opens a poe.ninja build page and receives its PoB code through the userscript + `window.opener`. */
@Component({
  selector: 'app-sync-button',
  templateUrl: './sync-button.html',
  styleUrl: './sync-button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SyncButton {
  private readonly destroyRef = inject(DestroyRef);

  /** poe.ninja build URL saved on the build form. */
  readonly poeNinjaUrl = input('');
  readonly disabled = input(false);
  readonly codeSynced = output<string>();

  protected readonly status = signal<SyncStatus | null>(null);
  protected readonly userscriptUrl = `${environment.apiBase}/api/userscript/poe-ninja-sync.user.js`;
  private pending: PendingSync | null = null;

  private readonly onMessage = (event: MessageEvent): void => {
    const pending = this.pending;
    if (!pending) return;

    const data = event.data;
    if (typeof data !== 'object' || data === null) return;
    const message = data as Record<string, unknown>;
    if (message['type'] !== SYNC_MESSAGE_TYPE || message['version'] !== 1) return;
    if (message['nonce'] !== pending.nonce) return;

    if (event.origin !== POE_NINJA_ORIGIN) {
      this.fail(`Unexpected message origin: ${event.origin}`);
      return;
    }
    if (event.source !== pending.popup) {
      this.fail('Message did not come from the opened poe.ninja tab.');
      return;
    }

    if (message['ok'] !== true) {
      const error =
        typeof message['error'] === 'string' && message['error'].trim()
          ? message['error'].trim()
          : 'The userscript could not read the PoB code.';
      this.fail(error);
      return;
    }

    const code = typeof message['code'] === 'string' ? message['code'].trim() : '';
    if (!this.isValidPobCode(code)) {
      this.fail('Received an empty or invalid PoB code.');
      return;
    }

    this.clearPending();
    this.status.set({
      kind: 'success',
      title: 'PoB code synced from poe.ninja.',
      details: ['Review the code in the form and click Save to apply it.'],
    });
    this.codeSynced.emit(code);
  };

  constructor() {
    window.addEventListener('message', this.onMessage);
    this.destroyRef.onDestroy(() => {
      this.clearPending();
      window.removeEventListener('message', this.onMessage);
    });
  }

  /** Clears the current status and cancels any pending sync (e.g. when the form is saved). */
  reset(): void {
    this.clearPending();
    this.status.set(null);
  }

  protected sync(): void {
    if (this.disabled()) return;
    this.clearPending();

    const normalizedUrl = normalizePoeNinjaBuildUrl(this.poeNinjaUrl());
    if (!normalizedUrl) {
      this.status.set({
        kind: 'error',
        title: 'Enter a valid poe.ninja build URL first.',
        details: ['Example: https://poe.ninja/poe2/profile/account/league/character/name'],
      });
      return;
    }

    const nonce = this.createNonce();
    const targetOrigin = window.location.origin;
    const params = new URLSearchParams({
      [SYNC_HASH_PARAM]: '1',
      nonce,
      target: targetOrigin,
    });
    const url = `${normalizedUrl}#${params.toString()}`;

    // Must stay synchronous inside the click handler, otherwise popup blockers reject it.
    const popup = window.open(url, '_blank');
    if (!popup) {
      this.status.set({
        kind: 'error',
        title: 'window.open returned null (popup blocked).',
        details: [
          'Allow popups for Twitch and try again.',
          'If popups are allowed, make sure https://poe.ninja is in the Config URL allowlist in the extension Capabilities.',
        ],
      });
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (this.pending?.nonce !== nonce) return;
      this.fail('Timed out waiting for the PoB code from poe.ninja.');
    }, SYNC_TIMEOUT_MS);

    const pollId = window.setInterval(() => {
      if (this.pending?.nonce !== nonce) return;
      if (popup.closed) {
        this.fail('The poe.ninja tab was closed before the code was synced.');
      }
    }, POPUP_POLL_MS);

    this.pending = { nonce, popup, targetOrigin, timeoutId, pollId };
    this.status.set({
      kind: 'pending',
      title: 'Opened poe.ninja, waiting for the PoB code…',
      details: [
        'The userscript will refresh the character when possible, click "Copy PoB code" automatically and close the poe.ninja tab when done.',
        'If nothing happens, click "Copy PoB code" on the poe.ninja tab yourself.',
      ],
    });
  }

  private fail(message: string): void {
    this.clearPending();
    this.status.set({ kind: 'error', title: message, details: [] });
  }

  private isValidPobCode(code: string): boolean {
    return (
      code.length > 0 &&
      new TextEncoder().encode(code).length <= MAX_POB_CODE_BYTES &&
      BASE64URL_RE.test(code.replace(/\s+/g, ''))
    );
  }

  private createNonce(): string {
    if (typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  private closePopup(popup: Window): void {
    try {
      popup.close();
    } catch {
      // The userscript also closes the tab; ignore cross-origin close failures.
    }
  }

  private clearPending(): void {
    if (!this.pending) return;
    const { popup, timeoutId, pollId } = this.pending;
    window.clearTimeout(timeoutId);
    window.clearInterval(pollId);
    this.pending = null;
    this.closePopup(popup);
  }
}
