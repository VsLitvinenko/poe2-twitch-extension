import type { BuildDto } from '@poe2-twitch/shared';
import { MOCK_BUILD } from './mock-build';
import { MOCK_BUILD_2 } from './mock-build-2';
import { MOCK_BUILD_3 } from './mock-build-3';

export interface MockBuildDef {
  id: string;
  label: string;
  build: BuildDto;
}

/** Dev-mode builds available in the UI (switchable in the panel header or via `?mock=<id>`). */
export const MOCK_BUILDS: readonly MockBuildDef[] = [
  { id: 'blood-mage', label: 'Blood Mage', build: MOCK_BUILD },
  { id: 'chayula', label: 'Acolyte of Chayula', build: MOCK_BUILD_2 },
  { id: 'ritualist', label: 'Ritualist', build: MOCK_BUILD_3 },
];

export const DEFAULT_MOCK_BUILD_ID = MOCK_BUILDS[0]!.id;

/** Resolves `?mock=<id|1-based index>` from the page URL (dev mode only). */
export function resolveInitialMockBuildId(search: string): string {
  const requested = new URLSearchParams(search).get('mock');
  if (!requested) return DEFAULT_MOCK_BUILD_ID;
  const byId = MOCK_BUILDS.find((mock) => mock.id === requested);
  if (byId) return byId.id;
  const index = Number(requested) - 1;
  if (Number.isInteger(index) && MOCK_BUILDS[index]) return MOCK_BUILDS[index]!.id;
  return DEFAULT_MOCK_BUILD_ID;
}
