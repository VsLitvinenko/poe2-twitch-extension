import { ERROR_CODES } from '@poe2-twitch/shared';

export type PobErrorCode =
  | typeof ERROR_CODES.INVALID_POB_CODE
  | typeof ERROR_CODES.POB_TOO_LARGE
  | typeof ERROR_CODES.UNSUPPORTED_TREE_VERSION
  | typeof ERROR_CODES.INVALID_POE_NINJA_URL
  | 'INVALID_REQUEST';

/** Error raised while validating or parsing a PoB build; mapped to an HTTP status by the API layer. */
export class PobError extends Error {
  constructor(
    readonly code: PobErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'PobError';
  }
}

export function pobErrorStatus(code: PobErrorCode): number {
  switch (code) {
    case ERROR_CODES.POB_TOO_LARGE:
      return 413;
    case ERROR_CODES.UNSUPPORTED_TREE_VERSION:
    case ERROR_CODES.INVALID_POE_NINJA_URL:
      return 422;
    default:
      return 400;
  }
}
