import type { BuildSummaryDto } from '@poe2-twitch/shared';

/** A build stored for a channel. `id` is a string (Mongo `ObjectId` hex or an in-memory id). */
export interface StoredBuild {
  id: string;
  channelId: string;
  code: string;
  characterName?: string;
  poeNinjaUrl?: string;
  note?: string;
  showNote: boolean;
  summary: BuildSummaryDto;
  createdAt: Date;
  updatedAt: Date;
}

/** Fields written when a build is created or fully replaced. */
export interface BuildWriteFields {
  code: string;
  characterName?: string;
  poeNinjaUrl?: string;
  note?: string;
  showNote: boolean;
  summary: BuildSummaryDto;
}

export interface BuildRepository {
  /** Builds of a channel, newest updated first. */
  listByChannel(channelId: string): Promise<StoredBuild[]>;
  getById(channelId: string, buildId: string): Promise<StoredBuild | null>;
  /** Creates a build; the first build of a channel becomes its active build. */
  create(channelId: string, fields: BuildWriteFields): Promise<StoredBuild>;
  /** Full replacement of a build; returns `null` when the build does not belong to the channel. */
  update(channelId: string, buildId: string, fields: BuildWriteFields): Promise<StoredBuild | null>;
  /**
   * Deletes a build. When it was the active build, the most recently updated remaining build
   * becomes active; when no builds remain, the active build is cleared.
   * Returns `false` when the build does not belong to the channel.
   */
  delete(channelId: string, buildId: string): Promise<boolean>;
  /** Marks a build as the active one (idempotent). Returns `false` when the build does not belong to the channel. */
  setActive(channelId: string, buildId: string): Promise<boolean>;
  /** Id of the active build of a channel, or `null` when none is active. */
  getActiveBuildId(channelId: string): Promise<string | null>;
}
