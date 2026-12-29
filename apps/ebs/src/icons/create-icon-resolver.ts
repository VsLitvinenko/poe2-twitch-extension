import { IconResolver, NullIconResolver } from './icon-resolver.js';
import type { Logger } from '../logger.js';
import { LocalIconResolver } from './local-icon-resolver.js';
import { Poe2DbIconResolver } from './poe2db-icon-resolver.js';
import { Poe2WikiIconResolver } from './poe2wiki-icon-resolver.js';

export const ICON_RESOLVER_KINDS = ['poe2wiki', 'poe2db', 'local', 'none'] as const;
export type IconResolverKind = (typeof ICON_RESOLVER_KINDS)[number];
export const DEFAULT_ICON_RESOLVER_KIND: IconResolverKind = 'poe2wiki';

function isIconResolverKind(value: string): value is IconResolverKind {
  return (ICON_RESOLVER_KINDS as readonly string[]).includes(value);
}

/** Parses the `ICON_RESOLVER` environment value (falls back to `poe2wiki`). */
export function parseIconResolverKind(raw: string | undefined): IconResolverKind {
  const value = raw?.trim().toLowerCase() || DEFAULT_ICON_RESOLVER_KIND;
  if (!isIconResolverKind(value)) {
    throw new Error(
      `Invalid ICON_RESOLVER value: ${raw} (expected "poe2wiki", "poe2db", "local" or "none")`,
    );
  }
  return value;
}

export interface CreateIconResolverOptions {
  /** Public API base URL used by the `local` resolver (`ICONS_BASE_URL`). */
  iconsBaseUrl?: string;
  /** Manifest path override for the `local` resolver. */
  manifestPath?: string;
}

/** Creates the icon resolver for the selected strategy (defaults to `poe2wiki`). */
export function createIconResolver(
  kind: IconResolverKind = DEFAULT_ICON_RESOLVER_KIND,
  logger?: Logger,
  options: CreateIconResolverOptions = {},
): IconResolver {
  switch (kind) {
    case 'poe2wiki':
      return new Poe2WikiIconResolver({ logger });
    case 'poe2db':
      return new Poe2DbIconResolver({ logger });
    case 'local':
      return new LocalIconResolver({
        logger,
        baseUrl: options.iconsBaseUrl,
        manifestPath: options.manifestPath,
      });
    case 'none':
      return new NullIconResolver();
  }
}
