/**
 * Copies text to the clipboard.
 *
 * Tries the synchronous legacy path first: it works inside a click gesture even when the async
 * Clipboard API is blocked for a cross-origin iframe by Permissions-Policy. Falls back to
 * `navigator.clipboard.writeText` (which still succeeds in iframes allowed to write).
 */
export async function copyText(text: string): Promise<boolean> {
  if (copyWithExecCommand(text)) {
    return true;
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Clipboard access is unavailable in this context.
  }
  return false;
}

function copyWithExecCommand(text: string): boolean {
  if (typeof document.execCommand !== 'function') {
    return false;
  }
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const helper = document.createElement('textarea');
  helper.value = text;
  helper.setAttribute('readonly', '');
  helper.setAttribute('aria-hidden', 'true');
  helper.style.position = 'fixed';
  helper.style.top = '0';
  helper.style.left = '-9999px';
  helper.style.opacity = '0';
  document.body.appendChild(helper);
  let copied = false;
  try {
    helper.focus();
    helper.select();
    helper.setSelectionRange(0, text.length);
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    helper.remove();
    previousFocus?.focus({ preventScroll: true });
  }
  return copied;
}
