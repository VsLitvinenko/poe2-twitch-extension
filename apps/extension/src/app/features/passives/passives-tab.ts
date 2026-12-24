import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { PassivesSummaryDto, PassiveNodeRefDto } from '@poe2-twitch/shared';
import { BuildStore } from '../../core/build-store';
import { nodeFlagLabel } from '../../core/build-format';
import { PassiveTreeView } from './passive-tree-view';
import { resolveChosenOption } from './passive-options';

interface SummarySection {
  id: string;
  label: string;
  nodes: PassiveNodeRefDto[];
}

interface NodeRow {
  ref: PassiveNodeRefDto;
  optionName: string | null;
  stats: string[];
  flagsLabel: string;
}

@Component({
  selector: 'app-passives-tab',
  imports: [PassiveTreeView],
  templateUrl: './passives-tab.html',
  styleUrl: './passives-tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PassivesTab {
  protected readonly store = inject(BuildStore);

  /** Tree is expanded inside this tab instead of opening a separate overlay. */
  protected readonly treeExpanded = signal(false);

  protected readonly passives = computed(() => this.store.build()?.passives ?? null);
  protected readonly tree = computed(() => this.store.tree());
  protected readonly className = computed(() => this.store.build()?.meta.className ?? '');

  protected readonly sections = computed<SummarySection[]>(() => {
    const p = this.passives();
    if (!p) return [];
    const summary: PassivesSummaryDto = p.summary;
    return [
      { id: 'keystones', label: 'Keystones', nodes: summary.keystones },
      { id: 'ascendancy', label: 'Ascendancy', nodes: summary.ascendancyNotables },
      { id: 'notables', label: 'Notables', nodes: summary.notables },
      { id: 'sockets', label: 'Jewel Sockets', nodes: summary.jewelSockets },
    ];
  });

  protected readonly totalAllocated = computed(() => this.passives()?.allocatedNodeIds.length ?? 0);

  protected readonly expandedRows = computed(() => {
    const rows = new Map<number, NodeRow>();
    const p = this.passives();
    const tree = this.tree();
    if (!p || !tree) return rows;
    for (const ref of this.allSummaryRefs(p)) {
      const node = tree.nodes[String(ref.id)];
      if (!node) continue;
      const chosen = resolveChosenOption(node, p, this.className());
      const isVariant = node.flags.includes('multipleChoiceVariant');
      rows.set(ref.id, {
        ref,
        optionName: chosen && !isVariant ? chosen.name : null,
        stats: chosen ? chosen.stats : ref.stats,
        flagsLabel: nodeFlagLabel(node.flags, node.ascendancyName),
      });
    }
    return rows;
  });

  private allSummaryRefs(p: NonNullable<ReturnType<typeof this.passives>>): PassiveNodeRefDto[] {
    return [
      ...p.summary.keystones,
      ...p.summary.ascendancyNotables,
      ...p.summary.notables,
      ...p.summary.jewelSockets,
    ];
  }

  protected toggleTree(): void {
    this.treeExpanded.update((v) => !v);
  }

  protected openTree(): void {
    this.treeExpanded.set(true);
    this.store.ensureTreeLoaded();
  }

  protected retryTree(): void {
    this.store.ensureTreeLoaded();
  }
}
