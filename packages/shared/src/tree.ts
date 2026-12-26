/** Slim passive tree data shared by the EBS and the frontend. */

export type TreeNodeFlag =
  | 'keystone'
  | 'notable'
  | 'jewelSocket'
  | 'attribute'
  | 'ascendancyStart'
  | 'classStart'
  | 'multipleChoice'
  | 'multipleChoiceVariant'
  | 'switchable'
  | 'onlyImage'
  | 'freeAllocate'
  | 'sinister';

export interface TreeNodeOptionDto {
  /** Option id (used by attribute / switchable nodes). */
  id: number;
  /** Effect id (used by variant nodes such as tattoos). */
  effectId?: number;
  /** Option group key (class or ascendancy name) for switchable nodes. */
  key?: string;
  name: string;
  stats: string[];
  icon?: string;
}

export interface TreeNodeDto {
  id: number;
  name: string;
  stats: string[];
  x: number;
  y: number;
  group: number;
  orbit: number;
  flags: TreeNodeFlag[];
  ascendancyName?: string;
  classesStart?: string[];
  /** PoB socket alias (e.g. `voices_jewel_slot1` for Sinister sockets granted by Voices). */
  aliasPassiveSocket?: string;
  /** Raw `.dds` icon path from `tree.json`. */
  icon?: string;
  options?: TreeNodeOptionDto[];
}

/** `[a, b, orbit]` — unique undirected edge; `orbit` is the PoB connection orbit. */
export type TreeEdgeDto = [a: number, b: number, orbit: number];

export interface TreeGroupDto {
  x: number;
  y: number;
}

export interface TreeConstantsDto {
  orbitRadii: number[];
  orbitAnglesByOrbit: number[][];
}

export interface TreeAscendancyDto {
  name: string;
  id: string;
}

export interface TreeClassDto {
  name: string;
  ascendancies: TreeAscendancyDto[];
}

export interface TreeBoundsDto {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface TreeDataDto {
  version: string;
  bounds: TreeBoundsDto;
  constants: TreeConstantsDto;
  classes: TreeClassDto[];
  groups: Record<string, TreeGroupDto>;
  nodes: Record<string, TreeNodeDto>;
  edges: TreeEdgeDto[];
}
