import { ERROR_CODES } from '@poe2-twitch/shared';

/** Validation error for build fields (mapped to `400 INVALID_BUILD_INPUT`). */
export class BuildInputError extends Error {
  readonly code = ERROR_CODES.INVALID_BUILD_INPUT;

  constructor(message: string) {
    super(message);
    this.name = 'BuildInputError';
  }
}

/** The build does not exist or does not belong to the channel (mapped to `404 BUILD_NOT_FOUND`). */
export class BuildNotFoundError extends Error {
  readonly code = ERROR_CODES.BUILD_NOT_FOUND;

  constructor(message = 'Build not found.') {
    super(message);
    this.name = 'BuildNotFoundError';
  }
}

/** The channel has no active build (mapped to `404 NO_BUILD`). */
export class NoBuildError extends Error {
  readonly code = ERROR_CODES.NO_BUILD;

  constructor(message = 'No active build configured for this channel.') {
    super(message);
    this.name = 'NoBuildError';
  }
}
