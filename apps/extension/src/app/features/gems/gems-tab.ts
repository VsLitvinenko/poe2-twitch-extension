import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import type { GemDto, SkillGroupDto } from '@poe2-twitch/shared';
import { BuildStore } from '../../core/build-store';
import { GemDescriptionsService } from '../../core/gem-descriptions.service';
import { IconFallback } from '../../core/icon-fallback';
import { GemTooltip } from './gem-tooltip/gem-tooltip';

interface GroupView {
  group: SkillGroupDto;
  active: GemDto | null;
  supports: GemDto[];
  sourceBadge: string | null;
  sourceTitle: string | null;
  weaponSets: number[];
  weaponSetsAll: boolean;
}

interface GemAnchor {
  gem: GemDto;
  element: HTMLElement;
}

const VIEWPORT_MARGIN = 8;
const ANCHOR_GAP = 8;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

@Component({
  selector: 'app-gems-tab',
  imports: [GemTooltip],
  templateUrl: './gems-tab.html',
  styleUrl: './gems-tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GemsTab {
  protected readonly store = inject(BuildStore);
  protected readonly descriptions = inject(GemDescriptionsService);
  private readonly destroyRef = inject(DestroyRef);

  /** Popover host of the floating tooltip (created only while a gem is active). */
  private readonly tipHost = viewChild('tip', { read: ElementRef });

  /** Resizing can clamp the panel's scroll position, which fires a scroll event. */
  private ignoreScrollUntil = 0;

  /** Icon URLs that failed to load; they fall back to the first-letter placeholder. */
  protected readonly iconFallback = new IconFallback();

  /** Gem shown due to mouse hover or keyboard focus. */
  private readonly hovered = signal<GemAnchor | null>(null);
  /** Gem pinned by click / tap / Enter / Space. */
  private readonly pinned = signal<GemAnchor | null>(null);

  protected readonly detail = computed(() => this.hovered() ?? this.pinned());
  protected readonly pinnedGem = computed(() => this.pinned()?.gem ?? null);
  protected readonly detailPinned = computed(() => {
    const detail = this.detail();
    return detail !== null && this.pinned()?.gem === detail.gem;
  });
  protected readonly detailDescription = computed(() => {
    const detail = this.detail();
    return detail ? this.descriptions.get(detail.gem.skillId) : null;
  });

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
      return {
        badge: 'Item',
        title: detail ? `${detail}${group.slot ? ' (' + group.slot + ')' : ''}` : null,
      };
    }
    if (source.startsWith('Tree:')) {
      return { badge: 'Tree', title: `Granted by passive tree node #${source.slice(5)}` };
    }
    return { badge: source, title: null };
  }

  protected gemTitle(gem: GemDto): string {
    return `${gem.name} — level ${gem.level}${gem.quality ? ', ' + gem.quality + '% quality' : ''}`;
  }

  // ---------- Tooltip interaction ----------

  constructor() {
    // A different build invalidates anchors and cached groups.
    effect(() => {
      this.store.build();
      this.hovered.set(null);
      this.pinned.set(null);
    });

    // Open / reposition the popover after the tooltip content has rendered.
    afterRenderEffect(() => {
      const detail = this.detail();
      this.detailDescription();
      this.detailPinned();
      const host = this.tipHost()?.nativeElement as HTMLElement | undefined;
      if (!detail || !host || !detail.element.isConnected) return;
      this.showTip(host);
      this.positionTip(host, detail.element);
    });

    afterNextRender(() => {
      document.addEventListener('scroll', this.onDocumentScroll, true);
      window.addEventListener('resize', this.onWindowResize);
      this.destroyRef.onDestroy(() => {
        document.removeEventListener('scroll', this.onDocumentScroll, true);
        window.removeEventListener('resize', this.onWindowResize);
      });
    });
  }

  protected onEnter(gem: GemDto, event: Event): void {
    this.hovered.set({ gem, element: event.currentTarget as HTMLElement });
  }

  protected onLeave(event: Event): void {
    const element = event.currentTarget as HTMLElement;
    if (this.hovered()?.element === element) {
      this.hovered.set(null);
    }
  }

  protected onActivate(gem: GemDto, event: Event): void {
    const element = event.currentTarget as HTMLElement;
    if (this.pinned()?.element === element) {
      this.pinned.set(null);
      // Mouse hover keeps the tooltip visible; touch / keyboard / pen should close it.
      const pointerType = event instanceof PointerEvent ? event.pointerType : '';
      if (pointerType !== 'mouse') {
        this.hovered.set(null);
      }
    } else {
      this.pinned.set({ gem, element });
    }
  }

  protected onGemKeydown(gem: GemDto, event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.onActivate(gem, event);
    }
  }

  @HostListener('document:keydown', ['$event'])
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.close();
    }
  }

  protected close(): void {
    this.hovered.set(null);
    this.pinned.set(null);
  }

  private readonly onDocumentScroll = (event: Event): void => {
    const host = this.tipHost()?.nativeElement as HTMLElement | undefined;
    const target = event.target;
    // Scrolling inside a pinned tooltip must not close it.
    if (host && target instanceof Node && host.contains(target)) return;
    // Keep the tooltip while a resize is still settling; onWindowResize repositions it.
    if (performance.now() < this.ignoreScrollUntil) return;
    this.close();
  };

  private readonly onWindowResize = (): void => {
    this.ignoreScrollUntil = performance.now() + 150;
    this.reposition();
    // Re-run once the layout (and any clamped scroll positions) has settled.
    requestAnimationFrame(() => this.reposition());
  };

  private reposition(): void {
    const detail = this.detail();
    const host = this.tipHost()?.nativeElement as HTMLElement | undefined;
    if (!detail || !host || !detail.element.isConnected) return;
    this.positionTip(host, detail.element);
  }

  private showTip(host: HTMLElement): void {
    // Without the Popover API the element still renders as a fixed-position tooltip.
    if (typeof host.showPopover !== 'function') return;
    try {
      if (!host.matches(':popover-open')) {
        host.showPopover();
      }
    } catch (err) {
      console.error('Failed to open gem tooltip', err);
    }
  }

  private positionTip(host: HTMLElement, anchor: HTMLElement): void {
    const anchorRect = anchor.getBoundingClientRect();
    const tipRect = host.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const maxLeft = Math.max(VIEWPORT_MARGIN, viewportWidth - tipRect.width - VIEWPORT_MARGIN);
    const left = clamp(
      anchorRect.left + anchorRect.width / 2 - tipRect.width / 2,
      VIEWPORT_MARGIN,
      maxLeft,
    );

    const belowTop = anchorRect.bottom + ANCHOR_GAP;
    const aboveTop = anchorRect.top - ANCHOR_GAP - tipRect.height;
    const fitsBelow = belowTop + tipRect.height <= viewportHeight - VIEWPORT_MARGIN;
    const fitsAbove = aboveTop >= VIEWPORT_MARGIN;

    let top: number;
    if (fitsBelow) {
      top = belowTop;
    } else if (fitsAbove) {
      top = aboveTop;
    } else {
      // Neither side fits: pick the side with more room and let the viewport clamp it.
      top = viewportHeight - anchorRect.bottom >= anchorRect.top ? belowTop : aboveTop;
    }

    const maxTop = Math.max(VIEWPORT_MARGIN, viewportHeight - tipRect.height - VIEWPORT_MARGIN);
    top = clamp(top, VIEWPORT_MARGIN, maxTop);

    host.style.left = `${Math.round(left)}px`;
    host.style.top = `${Math.round(top)}px`;
  }
}
