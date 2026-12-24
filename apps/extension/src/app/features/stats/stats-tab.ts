import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BuildStore } from '../../core/build-store';
import { STAT_GROUP_LABELS, buildStatGroups, type StatGroupId } from './stats-config';

interface GroupView {
  id: StatGroupId;
  label: string;
  stats: ReturnType<typeof buildStatGroups>[StatGroupId];
}

const GROUP_ORDER: readonly StatGroupId[] = ['offense', 'defense', 'resources', 'attributes'];

@Component({
  selector: 'app-stats-tab',
  templateUrl: './stats-tab.html',
  styleUrl: './stats-tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatsTab {
  protected readonly store = inject(BuildStore);

  protected readonly groups = computed<GroupView[]>(() => {
    const grouped = buildStatGroups(this.store.stats());
    return GROUP_ORDER.map((id) => ({
      id,
      label: STAT_GROUP_LABELS[id],
      stats: grouped[id],
    })).filter((g) => g.stats.length > 0);
  });
}
