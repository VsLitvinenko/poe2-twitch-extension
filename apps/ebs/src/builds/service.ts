import type {
  BuildDto,
  BuildListResponse,
  BuildSummaryDto,
  ChannelBuildDto,
  PobCodeDto,
} from '@poe2-twitch/shared';
import type { BuildRepository, BuildWriteFields, StoredBuild } from '../db/build-repository.js';
import type { IconResolver } from '../icons/icon-resolver.js';
import { silentLogger, type Logger } from '../logger.js';
import { PobError } from '../pob/errors.js';
import { parseBuild } from '../pob/parse.js';
import { BuildNotFoundError, NoBuildError } from './errors.js';
import type { NormalizedSaveBuildRequest } from './request.js';

export interface BuildServiceOptions {
  repository: BuildRepository;
  /** Icon resolver used when parsing the active build for viewers. */
  icons?: IconResolver;
  /** Logger for unexpected failures of persisted builds; defaults to a silent logger. */
  logger?: Logger;
}

/** Channel build operations: CRUD, active build switching and parsing of the viewer build. */
export class BuildService {
  private readonly repository: BuildRepository;
  private readonly icons: IconResolver | undefined;
  private readonly logger: Logger;

  constructor(options: BuildServiceOptions) {
    this.repository = options.repository;
    this.icons = options.icons;
    this.logger = options.logger ?? silentLogger;
  }

  async list(channelId: string): Promise<BuildListResponse> {
    const [builds, activeBuildId] = await Promise.all([
      this.repository.listByChannel(channelId),
      this.repository.getActiveBuildId(channelId),
    ]);
    return { builds: builds.map((build) => toDto(build, activeBuildId)) };
  }

  async create(channelId: string, request: NormalizedSaveBuildRequest): Promise<ChannelBuildDto> {
    const fields = await this.toWriteFields(request);
    const created = await this.repository.create(channelId, fields);
    const activeBuildId = await this.repository.getActiveBuildId(channelId);
    return toDto(created, activeBuildId);
  }

  async update(
    channelId: string,
    buildId: string,
    request: NormalizedSaveBuildRequest,
  ): Promise<ChannelBuildDto> {
    const fields = await this.toWriteFields(request);
    const updated = await this.repository.update(channelId, buildId, fields);
    if (!updated) throw new BuildNotFoundError();
    const activeBuildId = await this.repository.getActiveBuildId(channelId);
    return toDto(updated, activeBuildId);
  }

  async remove(channelId: string, buildId: string): Promise<void> {
    const deleted = await this.repository.delete(channelId, buildId);
    if (!deleted) throw new BuildNotFoundError();
  }

  async activate(channelId: string, buildId: string): Promise<BuildListResponse> {
    const activated = await this.repository.setActive(channelId, buildId);
    if (!activated) throw new BuildNotFoundError();
    return this.list(channelId);
  }

  /**
   * Parses the active build for viewers. The note is added to `meta` only when `showNote` is enabled.
   * Throws `NoBuildError` when the channel has no active build and `PobError` when the stored code no longer parses.
   */
  async getActiveBuild(channelId: string): Promise<BuildDto> {
    const build = await this.getActiveStoredBuild(channelId);

    try {
      const dto = await parseBuild({ code: build.code }, { icons: this.icons });
      applyStoredMeta(build, dto);
      return dto;
    } catch (err) {
      if (err instanceof PobError) {
        this.logger.error('stored active build failed to parse', {
          channelId,
          buildId: build.id,
          err,
        });
      }
      throw err;
    }
  }

  /** Raw PoB export code of the active build, without parsing or icon resolution. */
  async getActiveBuildCode(channelId: string): Promise<PobCodeDto> {
    const build = await this.getActiveStoredBuild(channelId);
    return { code: build.code };
  }

  private async getActiveStoredBuild(channelId: string): Promise<StoredBuild> {
    const activeBuildId = await this.repository.getActiveBuildId(channelId);
    if (!activeBuildId) throw new NoBuildError();
    const build = await this.repository.getById(channelId, activeBuildId);
    if (!build) throw new NoBuildError();
    return build;
  }

  /** Validates the PoB code (without resolving icons) and derives the build summary. */
  private async toWriteFields(request: NormalizedSaveBuildRequest): Promise<BuildWriteFields> {
    const parsed = await parseBuild({ code: request.code });
    const fields: BuildWriteFields = {
      code: request.code,
      showNote: request.showNote,
      summary: toSummary(parsed),
    };
    if (request.characterName) fields.characterName = request.characterName;
    if (request.poeNinjaUrl) fields.poeNinjaUrl = request.poeNinjaUrl;
    if (request.note) fields.note = request.note;
    return fields;
  }
}

function toSummary(build: BuildDto): BuildSummaryDto {
  return {
    className: build.meta.className,
    ascendancy: build.meta.ascendancy,
    level: build.meta.level,
    mainSkillName: build.meta.mainSkillName,
    mainSkillGroup: build.meta.mainSkillGroup,
    treeVersion: build.meta.treeVersion,
  };
}

/** Copies broadcaster-provided fields into the parsed build; the note only when it is public. */
function applyStoredMeta(build: StoredBuild, dto: BuildDto): void {
  delete dto.meta.characterName;
  delete dto.meta.note;
  if (build.characterName) dto.meta.characterName = build.characterName;
  if (build.showNote && build.note) dto.meta.note = build.note;
}

function toDto(build: StoredBuild, activeBuildId: string | null): ChannelBuildDto {
  const dto: ChannelBuildDto = {
    id: build.id,
    code: build.code,
    showNote: build.showNote,
    isActive: build.id === activeBuildId,
    summary: build.summary,
    createdAt: build.createdAt.toISOString(),
    updatedAt: build.updatedAt.toISOString(),
  };
  if (build.characterName) dto.characterName = build.characterName;
  if (build.poeNinjaUrl) dto.poeNinjaUrl = build.poeNinjaUrl;
  if (build.note) dto.note = build.note;
  return dto;
}
