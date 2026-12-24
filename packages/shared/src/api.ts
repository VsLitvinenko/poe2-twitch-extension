import type { BuildDto } from './build.js';

export const ERROR_CODES = {
  INVALID_POB_CODE: 'INVALID_POB_CODE',
  POB_TOO_LARGE: 'POB_TOO_LARGE',
  UNSUPPORTED_TREE_VERSION: 'UNSUPPORTED_TREE_VERSION',
  INVALID_POE_NINJA_URL: 'INVALID_POE_NINJA_URL',
  NO_BUILD: 'NO_BUILD',
  NOT_FOUND: 'NOT_FOUND',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export interface ApiErrorDto {
  error: ErrorCode | string;
  message: string;
}

/** Body of `POST /api/build/parse`. */
export interface ImportBuildRequest {
  code: string;
  characterName?: string;
  poeNinjaUrl?: string;
}

export type ParseBuildResponse = BuildDto;

export const SUPPORTED_TREE_VERSIONS = ['1_0'] as const;
export type TreeVersion = (typeof SUPPORTED_TREE_VERSIONS)[number];

export const MAX_POB_CODE_BYTES = 256 * 1024;
