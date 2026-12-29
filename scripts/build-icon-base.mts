#!/usr/bin/env node
/**
 * Builds the local icon base (`data/icons/`) used by `LocalIconResolver`.
 *
 * Usage:
 *   npm run build:icons [-- --only=gem,item,character] [--concurrency=4] [--refresh] [--dry-run]
 *
 * Sources of icon requests: the passive tree (`data/tree/1_0.json`, classes/ascendancies),
 * `data/item-bases.json` (base types), Path of Building PoE2 data (unique items and gems).
 * Icon URLs are resolved through `Poe2DbIconResolver` (shared disk cache in
 * `apps/ebs/data/icon-cache.json`), then the image files are downloaded from the poe2db CDN
 * into `data/icons/files/` and recorded in `data/icons/manifest.json`.
 */
import { createLogger } from '../apps/ebs/src/logger.js';
import { parseIconBaseArgs, buildIconBase } from './lib/icon-base-build.mts';

const USAGE = `Usage: npm run build:icons [-- options]

Options:
  --only=<kinds>        Comma-separated kinds to rebuild: gem, item, character (default: all)
  --concurrency=<n>     Parallel page requests and file downloads (default: 4)
  --refresh             Ignore the resolver disk cache and re-fetch every poe2db page
  --dry-run             Resolve icon URLs and report, without downloading or writing files
  -h, --help            Show this help
`;

async function main(): Promise<void> {
  let args;
  try {
    args = parseIconBaseArgs(process.argv.slice(2));
  } catch (err) {
    console.error((err as Error).message);
    console.error('');
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }

  if (args.help) {
    console.log(USAGE);
    return;
  }

  const logger = createLogger({ level: 'warn', format: 'text' });
  console.log(
    `Building local icon base${args.only ? ` (kinds: ${args.only.join(', ')})` : ''}` +
      `${args.refresh ? ' [refresh]' : ''}${args.dryRun ? ' [dry-run]' : ''}...`,
  );

  const summary = await buildIconBase({
    only: args.only,
    concurrency: args.concurrency,
    refresh: args.refresh,
    dryRun: args.dryRun,
    logger,
  });

  console.log('');
  console.log('Summary:');
  console.log(`  requests:         ${summary.requests}`);
  console.log(`  resolved:         ${summary.found}`);
  console.log(`  misses:           ${summary.misses}`);
  if (args.dryRun) {
    console.log(`  would download:   ${summary.wouldDownload}`);
    console.log(`  existing files:   ${summary.cached}`);
    console.log(`  manifest entries: ${summary.entries}`);
    console.log('\nDry run: nothing was written.');
  } else {
    console.log(`  downloaded:       ${summary.downloaded}`);
    console.log(`  cached files:     ${summary.cached}`);
    console.log(`  errors:           ${summary.errors}`);
    console.log(`  manifest entries: ${summary.entries}`);
    console.log(`  removed files:    ${summary.removedFiles}`);
  }
  if (summary.errors > 0) process.exitCode = 1;
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
