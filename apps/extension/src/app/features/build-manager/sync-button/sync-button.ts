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
const DASHBOARD_ORIGIN = 'https://dashboard.twitch.tv';
const SYNC_MESSAGE_TYPE = 'poe2-twitch-sync';
const EXTENSION_MESSAGE_SOURCE = 'poe2-twitch-extension';
const DASHBOARD_MESSAGE_SOURCE = 'poe2-twitch-dashboard-bridge';
const SYNC_HASH_PARAM = 'poe2-twitch-sync';
const SYNC_TIMEOUT_MS = 120_000;
const POPUP_POLL_MS = 500;
const POPUP_WINDOW_NAME = 'poe2-twitch-sync';
const POPUP_FEATURES = 'popup=yes,width=560,height=760,resizable=yes,scrollbars=yes';
const BASE64URL_RE = /^[A-Za-z0-9_-]+={0,2}$/;

type SyncStatusKind = 'pending' | 'synced' | 'error';

interface SyncStatus {
  kind: SyncStatusKind;
  title: string;
  details: string[];
}

interface PendingPopupSync {
  mode: 'popup';
  nonce: string;
  popup: Window;
  targetOrigin: string;
  timeoutId: number;
  pollId: number;
}

interface PendingBridgeSync {
  mode: 'bridge';
  nonce: string;
  timeoutId: number;
}

type PendingSync = PendingPopupSync | PendingBridgeSync;

/** Opens a poe.ninja build page and receives its PoB code through the userscript + `window.opener` or the dashboard bridge. */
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
  private readonly bridgeReady = signal(false);
  private pending: PendingSync | null = null;

  private readonly onMessage = (event: MessageEvent): void => {
    const data = event.data;
    if (typeof data !== 'object' || data === null) return;
    const message = data as Record<string, unknown>;
    if (message['type'] !== SYNC_MESSAGE_TYPE || message['version'] !== 1) return;

    if (message['source'] === DASHBOARD_MESSAGE_SOURCE) {
      this.onDashboardMessage(event, message);
      return;
    }

    this.onPopupMessage(event, message);
  };

  constructor() {
    window.addEventListener('message', this.onMessage);
    this.pingDashboardBridge();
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

    if (this.bridgeReady() && this.getDashboardWindow()) {
      this.startBridgeSync(normalizedUrl, nonce, targetOrigin);
      return;
    }

    this.startPopupSync(normalizedUrl, nonce, targetOrigin);
  }

  private startBridgeSync(normalizedUrl: string, nonce: string, targetOrigin: string): void {
    const timeoutId = window.setTimeout(() => {
      if (this.pending?.nonce !== nonce) return;
      this.fail('Timed out waiting for the PoB code from poe.ninja.');
    }, SYNC_TIMEOUT_MS);

    this.pending = { mode: 'bridge', nonce, timeoutId };
    const sent = this.postToDashboard({
      source: EXTENSION_MESSAGE_SOURCE,
      version: 1,
      type: SYNC_MESSAGE_TYPE,
      action: 'open',
      nonce,
      url: normalizedUrl,
      targetOrigin,
    });
    if (!sent) {
      this.fail('Could not reach the dashboard bridge. Reload the page and try again.');
      return;
    }

    this.status.set({
      kind: 'pending',
      title: 'Opened poe.ninja in a background tab, waiting for the PoB code…',
      details: [
        'The Twitch window keeps focus.',
        'The userscript will refresh the character when possible, click "Copy PoB code" automatically and close the background tab when done.',
        'If nothing happens, switch to the poe.ninja tab and click "Copy PoB code" there.',
      ],
    });
  }

  private startPopupSync(normalizedUrl: string, nonce: string, targetOrigin: string): void {
    const params = new URLSearchParams({
      [SYNC_HASH_PARAM]: '1',
      nonce,
      target: targetOrigin,
      transport: 'opener',
    });
    const url = `${normalizedUrl}#${params.toString()}`;

    // Must stay synchronous inside the click handler, otherwise popup blockers reject it.
    const popup = window.open(url, POPUP_WINDOW_NAME, POPUP_FEATURES);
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
      const pending = this.pending;
      if (!pending || pending.mode !== 'popup' || pending.nonce !== nonce) return;
      if (pending.popup.closed) {
        this.fail('The poe.ninja tab was closed before the code was synced.');
      }
    }, POPUP_POLL_MS);

    this.pending = { mode: 'popup', nonce, popup, targetOrigin, timeoutId, pollId };
    this.status.set({
      kind: 'pending',
      title: 'Opened poe.ninja, waiting for the PoB code…',
      details: [
        'The userscript will refresh the character when possible, click "Copy PoB code" automatically and close the poe.ninja tab when done.',
        'If nothing happens, click "Copy PoB code" on the poe.ninja tab yourself.',
      ],
    });
  }

  private onDashboardMessage(event: MessageEvent, message: Record<string, unknown>): void {
    const dashboardWindow = this.getDashboardWindow();
    if (!dashboardWindow || event.source !== dashboardWindow || event.origin !== DASHBOARD_ORIGIN) {
      return;
    }

    if (message['action'] === 'pong') {
      this.bridgeReady.set(true);
      return;
    }

    const pending = this.pending;
    if (!pending || pending.mode !== 'bridge') return;
    if (message['action'] !== 'result' || message['nonce'] !== pending.nonce) return;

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

    this.completeSync(code);
  }

  private onPopupMessage(event: MessageEvent, message: Record<string, unknown>): void {
    const pending = this.pending;
    if (!pending || pending.mode !== 'popup') return;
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

    this.completeSync(code);
  }

  private completeSync(code: string): void {
    this.clearPending();
    this.status.set({
      kind: 'synced',
      title: 'PoB code received — not saved yet.',
      details: ['Review the code in the form and click Save to apply it.'],
    });
    this.codeSynced.emit(code);
  }

  private fail(message: string): void {
    this.clearPending();
    this.status.set({ kind: 'error', title: message, details: [] });
  }

  private pingDashboardBridge(): void {
    this.postToDashboard({
      source: EXTENSION_MESSAGE_SOURCE,
      version: 1,
      type: SYNC_MESSAGE_TYPE,
      action: 'ping',
    });
  }

  private postToDashboard(message: Record<string, unknown>): boolean {
    const dashboardWindow = this.getDashboardWindow();
    if (!dashboardWindow) return false;
    try {
      dashboardWindow.postMessage(message, DASHBOARD_ORIGIN);
      return true;
    } catch {
      return false;
    }
  }

  private getDashboardWindow(): Window | null {
    const top = window.top;
    return top && top !== window ? (top as Window) : null;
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
      // The userscript also closes the popup; ignore cross-origin close failures.
    }
  }

  private clearPending(): void {
    const pending = this.pending;
    if (!pending) return;
    this.pending = null;
    window.clearTimeout(pending.timeoutId);

    if (pending.mode === 'popup') {
      window.clearInterval(pending.pollId);
      this.closePopup(pending.popup);
      return;
    }

    this.postToDashboard({
      source: EXTENSION_MESSAGE_SOURCE,
      version: 1,
      type: SYNC_MESSAGE_TYPE,
      action: 'cancel',
      nonce: pending.nonce,
    });
  }
}
