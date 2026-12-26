import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { PassivesSummaryDto, PassiveNodeRefDto } from '@poe2-twitch/shared';
import { BuildStore } from '../../core/build-store';
import { nodeFlagLabel } from '../../core/build-format';
import { PassiveTreeView } from './passive-tree-view/passive-tree-view';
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
  weaponSet: number | null;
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

  protected readonly passives = computed(() => this.store.build()?.passives ?? null);
  protected readonly tree = computed(() => this.store.tree());
  protected readonly className = computed(() => this.store.build()?.meta.className ?? '');

  protected readonly sections = computed<SummarySection[]>(() => {
    const p = this.passives();
    if (!p) return [];
    const summary: PassivesSummaryDto = p.summary;
    return [
      { id: 'ascendancy', label: 'Ascendancy', nodes: summary.ascendancyNotables },
      { id: 'keystones', label: 'Keystones', nodes: summary.keystones },
    ];
  });

  protected readonly expandedRows = computed(() => {
    const rows = new Map<number, NodeRow>();
    const p = this.passives();
    const tree = this.tree();
    if (!p || !tree) return rows;
    const weaponSetByNode = new Map<number, number>();
    for (const group of p.weaponSetNodes ?? []) {
      for (const nodeId of group.nodeIds) {
        if (!weaponSetByNode.has(nodeId)) weaponSetByNode.set(nodeId, group.weaponSet);
      }
    }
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
        weaponSet: node.flags.includes('jewelSocket') ? null : (weaponSetByNode.get(node.id) ?? null),
      });
    }
    return rows;
  });

  private allSummaryRefs(p: NonNullable<ReturnType<typeof this.passives>>): PassiveNodeRefDto[] {
    return [
      ...p.summary.ascendancyNotables,
      ...p.summary.keystones,
    ];
  }

  protected retryTree(): void {
    this.store.ensureTreeLoaded();
  }
}
