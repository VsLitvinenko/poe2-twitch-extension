// ==UserScript==
// @name         PoE2 Twitch Extension Sync
// @namespace    https://poe2tvtiltvinenko.ru/
// @version      0.2.1
// @description  Clicks "Copy PoB code" on a poe.ninja build page and sends the code to the PoE2 Twitch extension.
// @match        https://poe.ninja/*
// @updateURL    https://poe2tvtiltvinenko.ru/api/userscript/poe-ninja-sync.user.js
// @downloadURL  https://poe2tvtiltvinenko.ru/api/userscript/poe-ninja-sync.user.js
// @run-at       document-start
// @grant        none
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  const SYNC_PARAM = 'poe2-twitch-sync';
  const MESSAGE_TYPE = 'poe2-twitch-sync';
  const STORAGE_KEY = 'poe2-twitch-sync-context';
  const CONTEXT_TTL_MS = 10 * 60 * 1000;
  const MAX_POB_CODE_BYTES = 256 * 1024;
  const MIN_POB_CODE_LENGTH = 20;
  const BUTTON_TIMEOUT_MS = 45 * 1000;
  const OVERALL_TIMEOUT_MS = 75 * 1000;
  const RETRY_CLICK_MS = 5 * 1000;
  const MAX_CLICK_ATTEMPTS = 3;
  const CLOSE_DELAY_MS = 300;
  const BASE64URL_RE = /^[A-Za-z0-9_-]+={0,2}$/;
  const WEBSITE_ORIGIN = 'https://poe2tvtiltvinenko.ru';

  const context = loadContext();
  if (!context || context.done || !context.nonce) return;

  let panel = null;
  let panelOutput = null;
  let lastClickAt = 0;
  let clickCount = 0;

  function isAllowedTarget(target) {
    try {
      const url = new URL(target);
      if (url.origin === WEBSITE_ORIGIN) {
        return true;
      }
      if (url.protocol === 'https:' && /^(?:[a-z0-9-]+\.)?ext-twitch\.tv$/i.test(url.hostname)) {
        return true;
      }
      if (
        url.protocol === 'http:' &&
        (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
      ) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  function loadContext() {
    try {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      if (hashParams.get(SYNC_PARAM) === '1') {
        const nonce = hashParams.get('nonce') || '';
        const target = hashParams.get('target') || '';
        if (nonce && isAllowedTarget(target)) {
          const fresh = { nonce, target, createdAt: Date.now(), done: false };
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
          cleanHash();
          return fresh;
        }
      }
    } catch {
      // Fall through to the stored context.
    }

    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const stored = JSON.parse(raw);
      if (
        typeof stored?.nonce !== 'string' ||
        typeof stored?.target !== 'string' ||
        typeof stored?.createdAt !== 'number' ||
        !isAllowedTarget(stored.target) ||
        Date.now() - stored.createdAt > CONTEXT_TTL_MS
      ) {
        sessionStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return stored;
    } catch {
      return null;
    }
  }

  function saveContext() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(context));
    } catch {
      // Ignore storage failures; the in-memory context still works.
    }
  }

  function cleanHash() {
    try {
      const { pathname, search } = window.location;
      window.history.replaceState(null, '', `${pathname}${search}`);
    } catch {
      // Ignore history failures.
    }
  }

  function finish() {
    context.done = true;
    saveContext();
  }

  function closeTab() {
    window.setTimeout(() => {
      try {
        window.close();
      } catch {
        // The extension also closes the popup when it receives the message.
      }
    }, CLOSE_DELAY_MS);
  }

  function renderPanel() {
    if (!panel || !panelOutput) return;
    const lines = [
      `status: ${context.status || 'waiting'}`,
      `nonce: ${context.nonce}`,
      `targetOrigin: ${context.target}`,
      `openerPresent: ${window.opener !== null}`,
      `buttonClicks: ${clickCount}`,
    ];
    if (context.error) lines.push(`error: ${context.error}`);
    panelOutput.textContent = lines.join('\n');
  }

  function setStatus(status, error) {
    context.status = status;
    if (error) context.error = error;
    renderPanel();
  }

  function ensurePanel() {
    if (panel) return;
    if (!document.body) return;

    panel = document.createElement('div');
    panel.id = 'poe2-twitch-sync-panel';
    panel.setAttribute('role', 'status');
    panel.style.cssText =
      'position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:min(460px,calc(100vw - 32px));padding:10px 12px;border:1px solid #c5a059;border-radius:6px;background:rgba(14,12,10,.95);color:#e8e0d0;font:11px/1.45 ui-monospace,Consolas,monospace;box-shadow:0 8px 28px rgba(0,0,0,.55);';

    const title = document.createElement('div');
    title.textContent = 'PoE2 Twitch Extension Sync';
    title.style.cssText =
      'margin-bottom:6px;color:#e8c97a;font-size:12px;font-weight:bold;font-family:Georgia,serif;';

    panelOutput = document.createElement('pre');
    panelOutput.style.cssText = 'margin:0;white-space:pre-wrap;word-break:break-word;font:inherit;';

    panel.append(title, panelOutput);
    document.body.append(panel);
    renderPanel();
  }

  function sendFailure(error) {
    if (context.done) return;
    context.error = error;
    setStatus('error', error);
    finish();
    if (window.opener) {
      try {
        window.opener.postMessage(
          {
            type: MESSAGE_TYPE,
            version: 1,
            nonce: context.nonce,
            ok: false,
            error,
          },
          context.target,
        );
      } catch {
        // Nothing else we can do.
      }
    }
    closeTab();
  }

  function looksLikePobCode(text) {
    if (typeof text !== 'string') return false;
    const trimmed = text.trim();
    if (trimmed.length < MIN_POB_CODE_LENGTH) return false;
    if (new TextEncoder().encode(trimmed).length > MAX_POB_CODE_BYTES) return false;
    return BASE64URL_RE.test(trimmed.replace(/\s+/g, ''));
  }

  function handleClipboardText(text) {
    if (context.done) return;
    if (!looksLikePobCode(text)) return;

    const code = text.trim();
    if (!window.opener) {
      sendFailure('window.opener is unavailable on the poe.ninja page.');
      return;
    }

    try {
      window.opener.postMessage(
        {
          type: MESSAGE_TYPE,
          version: 1,
          nonce: context.nonce,
          ok: true,
          code,
        },
        context.target,
      );
      setStatus('synced');
      finish();
      closeTab();
    } catch (error) {
      sendFailure(error instanceof Error ? `${error.name}: ${error.message}` : String(error));
    }
  }

  function wrapClipboard() {
    try {
      const clipboard = navigator.clipboard;
      if (clipboard && typeof clipboard.writeText === 'function') {
        const originalWriteText = clipboard.writeText.bind(clipboard);
        const wrapped = function (text) {
          handleClipboardText(text);
          return originalWriteText(text);
        };
        try {
          clipboard.writeText = wrapped;
        } catch {
          Object.defineProperty(clipboard, 'writeText', {
            configurable: true,
            value: wrapped,
          });
        }
      }
    } catch {
      // Clipboard API may be unavailable; fall back to the `copy` event.
    }

    try {
      const proto = window.Clipboard && window.Clipboard.prototype;
      if (proto && typeof proto.write === 'function') {
        const originalWrite = proto.write;
        proto.write = function (items) {
          try {
            for (const item of items || []) {
              if (item?.types?.includes('text/plain')) {
                item
                  .getType('text/plain')
                  .then((blob) => blob.text())
                  .then((text) => handleClipboardText(text))
                  .catch(() => {});
              }
            }
          } catch {
            // Ignore inspection failures.
          }
          return originalWrite.call(this, items);
        };
      }
    } catch {
      // Ignore.
    }

    window.addEventListener('copy', (event) => {
      try {
        const text = event.clipboardData?.getData('text/plain');
        if (text) handleClipboardText(text);
      } catch {
        // Ignore.
      }
    });
  }

  function findCopyPobButton() {
    const buttons = document.querySelectorAll('button');
    let fallback = null;
    for (const button of buttons) {
      const label = [
        button.textContent || '',
        button.getAttribute('aria-label') || '',
        button.getAttribute('title') || '',
      ]
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (/pob/i.test(label)) return button;
      if (!fallback && button.querySelector('.lucide-copy')) fallback = button;
    }
    return fallback;
  }

  function isButtonReady(button) {
    return (
      !button.disabled &&
      button.getAttribute('aria-busy') !== 'true' &&
      button.getClientRects().length > 0
    );
  }

  function tryAutoClick() {
    if (context.done || clickCount >= MAX_CLICK_ATTEMPTS) return;
    if (clickCount > 0 && Date.now() - lastClickAt < RETRY_CLICK_MS) return;

    const button = findCopyPobButton();
    if (!button || !isButtonReady(button)) return;

    clickCount += 1;
    lastClickAt = Date.now();
    try {
      button.click();
      setStatus('clicked Copy PoB code, waiting for clipboard');
    } catch (error) {
      sendFailure(
        `Failed to click "Copy PoB code": ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  function startDomWatcher() {
    const observer = new MutationObserver(() => tryAutoClick());
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
    window.setInterval(tryAutoClick, 1000);
    window.setTimeout(() => {
      if (context.done) return;
      if (clickCount === 0) {
        sendFailure('Could not find the "Copy PoB code" button on the poe.ninja page.');
      }
    }, BUTTON_TIMEOUT_MS);
    window.setTimeout(() => {
      if (context.done) return;
      sendFailure('Timed out waiting for the PoB code. Click "Copy PoB code" on the page.');
    }, OVERALL_TIMEOUT_MS);
  }

  wrapClipboard();

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        ensurePanel();
        setStatus('waiting for the page');
        startDomWatcher();
      },
      { once: true },
    );
  } else {
    ensurePanel();
    setStatus('waiting for the page');
    startDomWatcher();
  }
})();
