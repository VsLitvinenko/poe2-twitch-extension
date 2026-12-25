import type { BuildDto } from './build.js';

export const ERROR_CODES = {
  INVALID_POB_CODE: 'INVALID_POB_CODE',
  POB_TOO_LARGE: 'POB_TOO_LARGE',
  UNSUPPORTED_TREE_VERSION: 'UNSUPPORTED_TREE_VERSION',
  INVALID_POE_NINJA_URL: 'INVALID_POE_NINJA_URL',
  INVALID_BUILD_INPUT: 'INVALID_BUILD_INPUT',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  BUILD_NOT_FOUND: 'BUILD_NOT_FOUND',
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

/** Body of `POST /api/channel/:channelId/builds` and `PUT /api/channel/:channelId/builds/:buildId`. */
export interface SaveBuildRequest {
  code: string;
  characterName?: string;
  poeNinjaUrl?: string;
  note?: string;
  showNote?: boolean;
}

/** Derived build fields computed by the EBS when a build is saved. */
export interface BuildSummaryDto {
  className: string;
  ascendancy: string;
  level: number;
  mainSkillName: string | null;
  mainSkillGroup: number | null;
  treeVersion: string;
}

/** Build stored for a channel, as returned to the broadcaster (config / live config). */
export interface ChannelBuildDto {
  id: string;
  code: string;
  characterName?: string;
  poeNinjaUrl?: string;
  note?: string;
  showNote: boolean;
  isActive: boolean;
  summary: BuildSummaryDto;
  createdAt: string;
  updatedAt: string;
}

export interface BuildListResponse {
  builds: ChannelBuildDto[];
}

export const SUPPORTED_TREE_VERSIONS = ['1_0'] as const;
export type TreeVersion = (typeof SUPPORTED_TREE_VERSIONS)[number];

export const MAX_POB_CODE_BYTES = 256 * 1024;
export const MAX_CHARACTER_NAME_LENGTH = 100;
export const MAX_NOTE_LENGTH = 1000;
