import { silentLogger, type Logger } from '../logger.js';
import {
  defaultIconManifestPath,
  iconPublicUrl,
  readIconManifest,
} from './icon-base.js';
import { IconResolver, type IconRequest } from './icon-resolver.js';

export interface LocalIconResolverOptions {
  /** Path to `data/icons/manifest.json`; defaults to the repository copy. */
  manifestPath?: string;
  /**
   * Public base URL of the EBS API (e.g. `https://poe2tvtiltvinenko.ru`). When empty,
   * icon URLs are root-relative (`/api/icons/<file>`), which only works for same-origin UIs.
   */
  baseUrl?: string;
  /** Logger for manifest read/parse failures; defaults to a silent logger. */
  logger?: Logger;
}

/**
 * Resolves icons from the prebuilt local icon base (`data/icons/`, built by
 * `scripts/build-icon-base.mts`) served by EBS at `GET /api/icons/<file>`.
 * Offline: requests missing from the manifest resolve to `null`.
 */
export class LocalIconResolver extends IconResolver {
  private readonly entries: ReadonlyMap<string, string>;
  private readonly baseUrl: string;

  constructor(options: LocalIconResolverOptions = {}) {
    super();
    this.baseUrl = options.baseUrl ?? '';
    const manifestPath = options.manifestPath ?? defaultIconManifestPath();
    const logger = (options.logger ?? silentLogger).child({ provider: 'local' });
    this.entries = new Map(Object.entries(readIconManifest(manifestPath, logger)));
  }

  /** Number of icons available in the local base. */
  get size(): number {
    return this.entries.size;
  }

  override async resolveAll(requests: readonly IconRequest[]): Promise<Map<string, string | null>> {
    const result = new Map<string, string | null>();
    for (const request of requests) {
      const entry = this.entries.get(request.key);
      const url = entry ? iconPublicUrl(this.baseUrl, entry) : '';
      result.set(request.key, url || null);
    }
    return result;
  }
}
