import mongoose, { Schema, Types } from 'mongoose';
import type { BuildSummaryDto } from '@poe2-twitch/shared';
import type { BuildRepository, BuildWriteFields, StoredBuild } from './build-repository.js';

interface BuildDoc {
  _id: Types.ObjectId;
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

interface ChannelDoc {
  _id: Types.ObjectId;
  channelId: string;
  activeBuildId: Types.ObjectId | null;
}

const summarySchema = new Schema<BuildSummaryDto>(
  {
    className: { type: String, required: true },
    ascendancy: { type: String, required: true },
    level: { type: Number, required: true },
    mainSkillName: { type: String, default: null },
    mainSkillGroup: { type: Number, default: null },
    treeVersion: { type: String, required: true },
  },
  { _id: false },
);

const buildSchema = new Schema<BuildDoc>(
  {
    channelId: { type: String, required: true },
    code: { type: String, required: true },
    characterName: { type: String },
    poeNinjaUrl: { type: String },
    note: { type: String },
    showNote: { type: Boolean, default: false },
    summary: { type: summarySchema, required: true },
  },
  { timestamps: true, collection: 'builds' },
);
buildSchema.index({ channelId: 1, createdAt: 1 });

const channelSchema = new Schema<ChannelDoc>(
  {
    channelId: { type: String, required: true, unique: true },
    activeBuildId: { type: Schema.Types.ObjectId, default: null },
  },
  { collection: 'channels' },
);

function toStoredBuild(doc: BuildDoc): StoredBuild {
  const build: StoredBuild = {
    id: doc._id.toHexString(),
    channelId: doc.channelId,
    code: doc.code,
    showNote: doc.showNote ?? false,
    summary: {
      className: doc.summary.className,
      ascendancy: doc.summary.ascendancy,
      level: doc.summary.level,
      mainSkillName: doc.summary.mainSkillName ?? null,
      mainSkillGroup: doc.summary.mainSkillGroup ?? null,
      treeVersion: doc.summary.treeVersion,
    },
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
  if (doc.characterName) build.characterName = doc.characterName;
  if (doc.poeNinjaUrl) build.poeNinjaUrl = doc.poeNinjaUrl;
  if (doc.note) build.note = doc.note;
  return build;
}

function toObjectId(id: string): Types.ObjectId | null {
  return Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : null;
}

/** MongoDB-backed `BuildRepository` (collections `builds` and `channels`). */
export class MongoBuildRepository implements BuildRepository {
  private readonly BuildModel: mongoose.Model<BuildDoc>;
  private readonly ChannelModel: mongoose.Model<ChannelDoc>;

  constructor(connection: mongoose.Connection = mongoose.connection) {
    this.BuildModel =
      (connection.models['Build'] as mongoose.Model<BuildDoc> | undefined) ??
      connection.model<BuildDoc>('Build', buildSchema);
    this.ChannelModel =
      (connection.models['Channel'] as mongoose.Model<ChannelDoc> | undefined) ??
      connection.model<ChannelDoc>('Channel', channelSchema);
  }

  async listByChannel(channelId: string): Promise<StoredBuild[]> {
    const docs = await this.BuildModel.find({ channelId })
      .sort({ updatedAt: -1 })
      .lean<BuildDoc[]>();
    return docs.map(toStoredBuild);
  }

  async getById(channelId: string, buildId: string): Promise<StoredBuild | null> {
    const objectId = toObjectId(buildId);
    if (!objectId) return null;
    const doc = await this.BuildModel.findOne({ _id: objectId, channelId }).lean<BuildDoc | null>();
    return doc ? toStoredBuild(doc) : null;
  }

  async create(channelId: string, fields: BuildWriteFields): Promise<StoredBuild> {
    const created = await this.BuildModel.create({
      channelId,
      ...this.toWritePayload(fields),
    });
    const build = toStoredBuild(created.toObject() as BuildDoc);
    // The first build of a channel becomes active.
    await this.ChannelModel.updateOne(
      { channelId },
      { $setOnInsert: { channelId, activeBuildId: created._id } },
      { upsert: true },
    );
    return build;
  }

  async update(
    channelId: string,
    buildId: string,
    fields: BuildWriteFields,
  ): Promise<StoredBuild | null> {
    const objectId = toObjectId(buildId);
    if (!objectId) return null;
    const updated = await this.BuildModel.findOneAndUpdate(
      { _id: objectId, channelId },
      { $set: this.toWritePayload(fields) },
      { new: true },
    ).lean<BuildDoc | null>();
    return updated ? toStoredBuild(updated) : null;
  }

  async delete(channelId: string, buildId: string): Promise<boolean> {
    const objectId = toObjectId(buildId);
    if (!objectId) return false;
    const deleted = await this.BuildModel.findOneAndDelete({
      _id: objectId,
      channelId,
    }).lean<BuildDoc | null>();
    if (!deleted) return false;

    const channel = await this.ChannelModel.findOne({ channelId }).lean<ChannelDoc | null>();
    if (channel?.activeBuildId?.equals(objectId)) {
      const next = await this.BuildModel.findOne({ channelId })
        .sort({ updatedAt: -1 })
        .select({ _id: 1 })
        .lean<{ _id: Types.ObjectId } | null>();
      await this.ChannelModel.updateOne(
        { channelId },
        { $set: { activeBuildId: next?._id ?? null } },
      );
    }
    return true;
  }

  async setActive(channelId: string, buildId: string): Promise<boolean> {
    const objectId = toObjectId(buildId);
    if (!objectId) return false;
    const exists = await this.BuildModel.exists({ _id: objectId, channelId });
    if (!exists) return false;
    await this.ChannelModel.updateOne(
      { channelId },
      { $set: { activeBuildId: objectId }, $setOnInsert: { channelId } },
      { upsert: true },
    );
    return true;
  }

  async getActiveBuildId(channelId: string): Promise<string | null> {
    const channel = await this.ChannelModel.findOne({ channelId }).lean<ChannelDoc | null>();
    return channel?.activeBuildId ? channel.activeBuildId.toHexString() : null;
  }

  private toWritePayload(fields: BuildWriteFields): Record<string, unknown> {
    return {
      code: fields.code,
      characterName: fields.characterName ?? null,
      poeNinjaUrl: fields.poeNinjaUrl ?? null,
      note: fields.note ?? null,
      showNote: fields.showNote,
      summary: fields.summary,
    };
  }
}
