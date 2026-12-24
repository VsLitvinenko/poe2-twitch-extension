import { treeIconUrl } from '../../core/build-format';

/**
 * Lazy, deduplicated loader for passive tree node icons on the poe2db CDN.
 * Only nodes visible at an icon-sized zoom level request an image.
 * Failed loads are cached negatively so the canvas falls back to a drawn circle.
 */

export interface NodeIconEntry {
  status: 'loading' | 'ready' | 'error';
  img: HTMLImageElement | null;
}

const cache = new Map<string, NodeIconEntry>();
const queue: string[] = [];
let active = 0;
const MAX_CONCURRENT = 8;
let listener: (() => void) | null = null;

export function setNodeIconListener(callback: (() => void) | null): void {
  listener = callback;
}

/** Returns the icon entry for a raw tree.json icon path, starting a load on first request. */
export function getNodeIcon(rawPath: string | null | undefined): NodeIconEntry | null {
  if (!rawPath) {
    return null;
  }
  const url = treeIconUrl(rawPath);
  if (!url) {
    return null;
  }
  const existing = cache.get(url);
  if (existing) {
    return existing;
  }
  const entry: NodeIconEntry = { status: 'loading', img: null };
  cache.set(url, entry);
  queue.push(url);
  pump();
  return entry;
}

function pump(): void {
  while (active < MAX_CONCURRENT && queue.length > 0) {
    const url = queue.shift();
    if (url === undefined) {
      return;
    }
    const entry = cache.get(url);
    if (!entry) {
      continue;
    }
    active++;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      entry.status = 'ready';
      entry.img = img;
      active--;
      listener?.();
      pump();
    };
    img.onerror = () => {
      entry.status = 'error';
      active--;
      listener?.();
      pump();
    };
    img.src = url;
  }
}
