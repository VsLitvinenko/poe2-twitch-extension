import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { GemDto, SkillGroupDto } from '@poe2-twitch/shared';
import { BuildStore } from '../../core/build-store';
import { IconFallback } from '../../core/icon-fallback';

interface GroupView {
  group: SkillGroupDto;
  active: GemDto | null;
  supports: GemDto[];
  sourceBadge: string | null;
  sourceTitle: string | null;
  weaponSets: number[];
  weaponSetsAll: boolean;
}

@Component({
  selector: 'app-gems-tab',
  templateUrl: './gems-tab.html',
  styleUrl: './gems-tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GemsTab {
  protected readonly store = inject(BuildStore);

  /** Icon URLs that failed to load; they fall back to the first-letter placeholder. */
  protected readonly iconFallback = new IconFallback();

  protected onIconError(url: string): void {
    this.iconFallback.onError(url);
  }

  protected readonly groups = computed<GroupView[]>(() => {
    const build = this.store.build();
    const groups = build?.skillGroups ?? [];
    const weaponSetCount = Math.max(2, build?.weaponSetCount ?? 2);
    return groups.map((group) => {
      const active = group.gems.find((g) => !g.isSupport) ?? group.gems[0] ?? null;
      const supports = group.gems.filter((g) => g !== active);
      const { badge, title } = this.describeSource(group);
      const weaponSets = group.weaponSets.filter((set) => set >= 1 && set <= weaponSetCount);
      return {
        group,
        active,
        supports,
        sourceBadge: badge,
        sourceTitle: title,
        weaponSets,
        weaponSetsAll: weaponSets.length === weaponSetCount,
      };
    });
  });

  private describeSource(group: SkillGroupDto): { badge: string | null; title: string | null } {
    const source = group.source;
    if (!source) return { badge: null, title: null };
    if (source.startsWith('Item:')) {
      const parts = source.split(':');
      const detail = parts.slice(2).join(':');
      return { badge: 'Item', title: detail ? `${detail}${group.slot ? ' (' + group.slot + ')' : ''}` : null };
    }
    if (source.startsWith('Tree:')) {
      return { badge: 'Tree', title: `Granted by passive tree node #${source.slice(5)}` };
    }
    return { badge: source, title: null };
  }

  protected gemTitle(gem: GemDto): string {
    return `${gem.name} — level ${gem.level}${gem.quality ? ', ' + gem.quality + '% quality' : ''}`;
  }
}
