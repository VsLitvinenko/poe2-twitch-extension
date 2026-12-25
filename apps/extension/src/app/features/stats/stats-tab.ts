import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BuildStore } from '../../core/build-store';
import {
  STAT_GROUP_LABELS,
  STAT_GROUP_ORDER,
  buildStatGroups,
  type StatGroupId,
  type StatRowView,
} from './stats-config';

interface GroupView {
  id: StatGroupId;
  label: string;
  rows: StatRowView[];
}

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
    return STAT_GROUP_ORDER.map((id) => ({
      id,
      label: STAT_GROUP_LABELS[id],
      rows: grouped[id],
    })).filter((g) => g.rows.length > 0);
  });
}
