import type { BuildRepository, BuildWriteFields, StoredBuild } from './build-repository.js';

interface ChannelState {
  activeBuildId: string | null;
  builds: Map<string, StoredBuild>;
}

/**
 * In-memory `BuildRepository` used by tests and by development without `MONGODB_URI`.
 * Data is lost on restart.
 */
export class InMemoryBuildRepository implements BuildRepository {
  private readonly channels = new Map<string, ChannelState>();
  private nextId = 1;
  private clock = 0;

  async listByChannel(channelId: string): Promise<StoredBuild[]> {
    const state = this.channels.get(channelId);
    if (!state) return [];
    return [...state.builds.values()]
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map((build) => ({ ...build }));
  }

  async getById(channelId: string, buildId: string): Promise<StoredBuild | null> {
    const build = this.channels.get(channelId)?.builds.get(buildId);
    return build ? { ...build } : null;
  }

  async create(channelId: string, fields: BuildWriteFields): Promise<StoredBuild> {
    const state = this.channelState(channelId);
    const now = this.tick();
    const build: StoredBuild = {
      ...fields,
      id: `b${this.nextId++}`,
      channelId,
      createdAt: now,
      updatedAt: now,
    };
    state.builds.set(build.id, build);
    if (!state.activeBuildId) {
      state.activeBuildId = build.id;
    }
    return { ...build };
  }

  async update(
    channelId: string,
    buildId: string,
    fields: BuildWriteFields,
  ): Promise<StoredBuild | null> {
    const state = this.channels.get(channelId);
    const existing = state?.builds.get(buildId);
    if (!state || !existing) return null;
    const updated: StoredBuild = {
      ...fields,
      id: existing.id,
      channelId,
      createdAt: existing.createdAt,
      updatedAt: this.tick(),
    };
    state.builds.set(buildId, updated);
    return { ...updated };
  }

  async delete(channelId: string, buildId: string): Promise<boolean> {
    const state = this.channels.get(channelId);
    if (!state || !state.builds.has(buildId)) return false;
    state.builds.delete(buildId);
    if (state.activeBuildId === buildId) {
      state.activeBuildId = this.newestBuildId(state);
    }
    return true;
  }

  async setActive(channelId: string, buildId: string): Promise<boolean> {
    const state = this.channels.get(channelId);
    if (!state || !state.builds.has(buildId)) return false;
    state.activeBuildId = buildId;
    return true;
  }

  async getActiveBuildId(channelId: string): Promise<string | null> {
    return this.channels.get(channelId)?.activeBuildId ?? null;
  }

  private channelState(channelId: string): ChannelState {
    let state = this.channels.get(channelId);
    if (!state) {
      state = { activeBuildId: null, builds: new Map() };
      this.channels.set(channelId, state);
    }
    return state;
  }

  private newestBuildId(state: ChannelState): string | null {
    let newest: StoredBuild | null = null;
    for (const build of state.builds.values()) {
      if (!newest || build.updatedAt.getTime() > newest.updatedAt.getTime()) {
        newest = build;
      }
    }
    return newest?.id ?? null;
  }

  /** Monotonic clock so that ordering by `updatedAt` is deterministic within a millisecond. */
  private tick(): Date {
    this.clock += 1;
    return new Date(this.clock);
  }
}
