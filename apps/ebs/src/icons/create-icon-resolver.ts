import { IconResolver, NullIconResolver } from './icon-resolver.js';
import { Poe2DbIconResolver } from './poe2db-icon-resolver.js';
import { Poe2WikiIconResolver } from './poe2wiki-icon-resolver.js';

export type IconResolverKind = 'poe2wiki' | 'poe2db' | 'none';

/** Creates the icon resolver selected by the `ICON_RESOLVER` environment variable. */
export function createIconResolver(kind: IconResolverKind): IconResolver {
  switch (kind) {
    case 'poe2wiki':
      return new Poe2WikiIconResolver();
    case 'poe2db':
      return new Poe2DbIconResolver();
    case 'none':
      return new NullIconResolver();
  }
}
