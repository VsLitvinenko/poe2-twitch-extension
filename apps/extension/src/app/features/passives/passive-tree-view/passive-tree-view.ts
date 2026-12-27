import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { PassivesDto, TreeDataDto } from '@poe2-twitch/shared';
import { nodeFlagLabel } from '../../../core/helpers/build-format';
import { resolveChosenOption } from '../passive-options';
import {
  TAU,
  buildScene,
  clamp,
  fitTransform,
  traceEdge,
  type Bounds,
  type EdgeShape,
  type RenderNode,
  type TreeScene,
  type ViewTransform,
} from '../tree-geometry';

interface PointerPoint {
  x: number;
  y: number;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  moved: boolean;
}

interface PinchState {
  dist: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  midX: number;
  midY: number;
}

interface TooltipView {
  id: number;
  title: string;
  subtitle: string | null;
  type: string;
  ascendancyName: string | null;
  allocated: boolean;
  weaponSet: number | null;
  optionName: string | null;
  stats: string[];
  pinned: boolean;
  x: number;
  y: number;
  flipX: boolean;
  flipY: boolean;
}

/** Colour palette for passive nodes restricted to a specific weapon set (cycles for set 6+). */
const WEAPON_SET_COLORS = ['#ff6b6b', '#38bdf8', '#a3e635', '#f59e0b', '#4fd1c5'] as const;

export function weaponSetColor(weaponSet: number): string {
  return WEAPON_SET_COLORS[(Math.max(1, weaponSet) - 1) % WEAPON_SET_COLORS.length]!;
}

const FIT_PADDING = 28;
const MAX_SCALE = 0.6;
const MIN_ALLOCATED_RPX = 2.2;
const MIN_DOT_RPX = 0.8;

@Component({
  selector: 'app-passive-tree-view',
  templateUrl: './passive-tree-view.html',
  styleUrl: './passive-tree-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'tree-host' },
})
export class PassiveTreeView {
  readonly tree = input.required<TreeDataDto>();
  readonly passives = input.required<PassivesDto>();
  readonly className = input.required<string>();

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly weaponSetColor = weaponSetColor;

  /** Weapon set numbers shown in the legend: the first three, or as many as the build uses. */
  protected readonly weaponSetLegend = computed(() => {
    const used = (this.passives().weaponSetNodes ?? []).map((g) => g.weaponSet);
    const count = Math.max(3, ...used);
    return Array.from({ length: count }, (_, i) => i + 1);
  });
  protected readonly view = signal<ViewTransform>({ scale: 1, offsetX: 0, offsetY: 0 });
  protected readonly hovered = signal<RenderNode | null>(null);
  protected readonly pinned = signal<RenderNode | null>(null);
  protected readonly dragging = signal(false);

  protected readonly scene = computed<TreeScene>(() =>
    buildScene(this.tree(), this.passives()),
  );

  protected readonly fitBuildScale = computed(() => {
    const { width, height } = this.size();
    if (width <= 0 || height <= 0) return 0;
    const bounds = this.scene().allocatedBounds ?? this.tree().bounds;
    return fitTransform(bounds, width, height, FIT_PADDING).scale;
  });

  protected readonly zoomLabel = computed(() => {
    const base = this.fitBuildScale();
    return base > 0 ? `${Math.round((this.view().scale / base) * 100)}%` : '';
  });

  protected readonly tooltipNode = computed(() => this.hovered() ?? this.pinned());

  protected readonly tooltipView = computed<TooltipView | null>(() => {
    const rn = this.tooltipNode();
    if (!rn) return null;
    const { width, height } = this.size();
    const v = this.view();
    const node = rn.node;
    const chosen = rn.allocated ? resolveChosenOption(node, this.passives(), this.className()) : null;
    const isVariant = node.flags.includes('multipleChoiceVariant');
    const stats = chosen ? chosen.stats : node.stats;
    const title = isVariant && chosen ? chosen.name : node.name;
    const subtitle = isVariant && chosen && chosen.name !== node.name ? node.name : null;
    const optionName = chosen && !isVariant ? chosen.name : null;

    const sx = node.x * v.scale + v.offsetX;
    const sy = node.y * v.scale + v.offsetY;
    const flipX = sx > width * 0.6;
    const flipY = sy > height * 0.55;

    return {
      id: node.id,
      title,
      subtitle,
      type: nodeFlagLabel(node.flags, node.ascendancyName),
      ascendancyName: node.ascendancyName ?? null,
      allocated: rn.allocated,
      weaponSet: rn.weaponSet,
      optionName,
      stats,
      pinned: this.pinned()?.node.id === node.id,
      x: clamp(flipX ? sx - 14 : sx + 14, 8, Math.max(8, width - 8)),
      y: clamp(flipY ? sy - 10 : sy + 10, 8, Math.max(8, height - 8)),
      flipX,
      flipY,
    };
  });

  private readonly pointers = new Map<number, PointerPoint>();
  private drag: DragState | null = null;
  private pinch: PinchState | null = null;
  private viewMode: 'build' | 'all' = 'build';
  /** Set once the user pans or zooms manually; disables automatic refit on resize. */
  private manualView = false;
  private rafId = 0;

  constructor() {
    // Keep the view fitted while the panel is resized until the user takes manual control.
    effect(() => {
      const { width, height } = this.size();
      const scene = this.scene();
      if (width <= 0 || height <= 0) return;
      if (this.manualView) return;
      const bounds = this.viewMode === 'all' ? this.tree().bounds : (scene.allocatedBounds ?? this.tree().bounds);
      this.view.set(this.computeFit(bounds, width, height));
    });

    // Repaint whenever anything visible changes.
    effect(() => {
      this.scene();
      this.view();
      this.size();
      this.hovered();
      this.pinned();
      this.scheduleRender();
    });

    afterNextRender(() => {
      const canvas = this.canvasRef().nativeElement;
      const host = this.hostRef.nativeElement;
      const resizeObserver = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (!rect) return;
        this.size.set({ width: Math.round(rect.width), height: Math.round(rect.height) });
      });
      resizeObserver.observe(host);

      const onWheel = (event: WheelEvent) => this.handleWheel(event);
      canvas.addEventListener('wheel', onWheel, { passive: false });

      this.destroyRef.onDestroy(() => {
        resizeObserver.disconnect();
        canvas.removeEventListener('wheel', onWheel);
        if (this.rafId) cancelAnimationFrame(this.rafId);
      });
    });
  }

  // ---------- Viewport helpers ----------

  private computeFit(bounds: Bounds, width: number, height: number): ViewTransform {
    const t = fitTransform(bounds, width, height, FIT_PADDING);
    return { ...t, scale: clamp(t.scale, this.minScale(), MAX_SCALE) };
  }

  private minScale(): number {
    const { width, height } = this.size();
    if (width <= 0 || height <= 0) return 0.0001;
    const fitAll = fitTransform(this.tree().bounds, width, height, FIT_PADDING).scale;
    return Math.max(0.0001, fitAll * 0.75);
  }

  private applyFit(mode: 'build' | 'all'): void {
    const { width, height } = this.size();
    if (width <= 0 || height <= 0) return;
    const bounds = mode === 'all' ? this.tree().bounds : (this.scene().allocatedBounds ?? this.tree().bounds);
    this.viewMode = mode;
    this.view.set(this.computeFit(bounds, width, height));
  }

  private zoomAt(factor: number, anchorX: number, anchorY: number): void {
    const v = this.view();
    const next = clamp(v.scale * factor, this.minScale(), MAX_SCALE);
    if (next === v.scale) return;
    const k = next / v.scale;
    this.manualView = true;
    this.view.set({
      scale: next,
      offsetX: anchorX - (anchorX - v.offsetX) * k,
      offsetY: anchorY - (anchorY - v.offsetY) * k,
    });
  }

  private panBy(dx: number, dy: number): void {
    const v = this.view();
    this.manualView = true;
    this.view.set({ scale: v.scale, offsetX: v.offsetX + dx, offsetY: v.offsetY + dy });
  }

  // ---------- Toolbar / keyboard actions ----------

  protected fitBuild(): void {
    this.manualView = false;
    this.applyFit('build');
  }

  protected fitAll(): void {
    this.manualView = false;
    this.applyFit('all');
  }

  protected resetView(): void {
    this.pinned.set(null);
    this.hovered.set(null);
    this.fitBuild();
  }

  protected zoomIn(): void {
    const { width, height } = this.size();
    this.hovered.set(null);
    this.zoomAt(1.35, width / 2, height / 2);
  }

  protected zoomOut(): void {
    const { width, height } = this.size();
    this.hovered.set(null);
    this.zoomAt(1 / 1.35, width / 2, height / 2);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const { width, height } = this.size();
    switch (event.key) {
      case 'ArrowLeft':
        this.panBy(64, 0);
        break;
      case 'ArrowRight':
        this.panBy(-64, 0);
        break;
      case 'ArrowUp':
        this.panBy(0, 64);
        break;
      case 'ArrowDown':
        this.panBy(0, -64);
        break;
      case '+':
      case '=':
        this.zoomAt(1.25, width / 2, height / 2);
        break;
      case '-':
      case '_':
        this.zoomAt(0.8, width / 2, height / 2);
        break;
      case '0':
      case 'f':
      case 'F':
        this.fitBuild();
        break;
      case 'a':
      case 'A':
        this.fitAll();
        break;
      case 'Escape':
        this.pinned.set(null);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  // ---------- Pointer interaction ----------

  private localPoint(event: PointerEvent | WheelEvent): PointerPoint {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const canvas = event.currentTarget as HTMLCanvasElement;
    const point = this.localPoint(event);
    this.pointers.set(event.pointerId, point);
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort (may fail for synthetic events).
    }
    canvas.focus({ preventScroll: true });

    if (this.pointers.size === 1) {
      const v = this.view();
      this.drag = {
        pointerId: event.pointerId,
        startX: point.x,
        startY: point.y,
        offsetX: v.offsetX,
        offsetY: v.offsetY,
        moved: false,
      };
      this.pinch = null;
    } else if (this.pointers.size === 2) {
      const pts = [...this.pointers.values()];
      const a = pts[0];
      const b = pts[1];
      if (a && b) {
        const v = this.view();
        this.pinch = {
          dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
          scale: v.scale,
          offsetX: v.offsetX,
          offsetY: v.offsetY,
          midX: (a.x + b.x) / 2,
          midY: (a.y + b.y) / 2,
        };
        this.drag = null;
        this.hovered.set(null);
      }
    }
    this.dragging.set(true);
  }

  protected onPointerMove(event: PointerEvent): void {
    const point = this.localPoint(event);
    if (this.pointers.has(event.pointerId)) {
      this.pointers.set(event.pointerId, point);
    }

    if (this.pointers.size >= 2 && this.pinch) {
      const pts = [...this.pointers.values()];
      const a = pts[0];
      const b = pts[1];
      if (!a || !b) return;
      const p = this.pinch;
      const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const next = clamp(p.scale * (dist / p.dist), this.minScale(), MAX_SCALE);
      const worldX = (p.midX - p.offsetX) / p.scale;
      const worldY = (p.midY - p.offsetY) / p.scale;
      this.manualView = true;
      this.view.set({ scale: next, offsetX: midX - worldX * next, offsetY: midY - worldY * next });
      return;
    }

    if (this.drag && this.drag.pointerId === event.pointerId) {
      const dx = point.x - this.drag.startX;
      const dy = point.y - this.drag.startY;
      if (!this.drag.moved && Math.hypot(dx, dy) > 4) {
        this.drag.moved = true;
        this.hovered.set(null);
      }
      if (this.drag.moved) {
        this.manualView = true;
        const v = this.view();
        this.view.set({ scale: v.scale, offsetX: this.drag.offsetX + dx, offsetY: this.drag.offsetY + dy });
        return;
      }
    }

    if (this.pointers.size === 0) {
      this.hovered.set(this.hitTest(point.x, point.y));
    }
  }

  protected onPointerUp(event: PointerEvent): void {
    const canvas = event.currentTarget as HTMLCanvasElement;
    const wasSingle = this.pointers.size === 1;
    const drag = this.drag;
    this.pointers.delete(event.pointerId);
    try {
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    } catch {
      // ignore
    }

    if (this.pointers.size === 1) {
      // Pinch ended with one finger still down: continue panning from the remaining pointer.
      const remaining = [...this.pointers.entries()][0];
      this.pinch = null;
      if (remaining) {
        const v = this.view();
        this.drag = {
          pointerId: remaining[0],
          startX: remaining[1].x,
          startY: remaining[1].y,
          offsetX: v.offsetX,
          offsetY: v.offsetY,
          moved: true,
        };
      }
      return;
    }

    if (this.pointers.size === 0) {
      this.pinch = null;
      this.drag = null;
      this.dragging.set(false);
      if (wasSingle && drag && !drag.moved && event.type === 'pointerup') {
        const point = this.localPoint(event);
        const hit = this.hitTest(point.x, point.y);
        if (hit) {
          const current = this.pinned();
          this.pinned.set(current?.node.id === hit.node.id ? null : hit);
          this.hovered.set(hit);
        } else {
          this.pinned.set(null);
        }
      }
    }
  }

  protected onPointerLeave(): void {
    if (this.pointers.size === 0) {
      this.hovered.set(null);
    }
  }

  private handleWheel(event: WheelEvent): void {
    event.preventDefault();
    const point = this.localPoint(event);
    const dy = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    const factor = clamp(Math.exp(-dy * 0.0015), 0.5, 2);
    this.hovered.set(null);
    this.zoomAt(factor, point.x, point.y);
  }

  private hitTest(px: number, py: number): RenderNode | null {
    const scene = this.scene();
    const v = this.view();
    let best: RenderNode | null = null;
    let bestScore = Infinity;
    for (const n of scene.nodes) {
      const sx = n.x * v.scale + v.offsetX;
      const sy = n.y * v.scale + v.offsetY;
      const dx = px - sx;
      const dy = py - sy;
      if (Math.abs(dx) > 28 || Math.abs(dy) > 28) continue;
      const rPx = Math.max(n.radius * v.scale, n.allocated ? MIN_ALLOCATED_RPX : MIN_DOT_RPX);
      const threshold = Math.max(rPx + 4, 9);
      const dist = Math.hypot(dx, dy);
      if (dist > threshold) continue;
      const score = dist - (n.allocated ? 1.5 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = n;
      }
    }
    return best;
  }

  // ---------- Rendering ----------

  private scheduleRender(): void {
    if (this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      this.render();
    });
  }

  private render(): void {
    const canvas = this.canvasRef().nativeElement;
    const { width, height } = this.size();
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const scene = this.scene();
    const view = this.view();
    const scale = view.scale;
    const ox = view.offsetX;
    const oy = view.offsetY;

    // World-space viewport (with a small margin for nodes/edges straddling the edge).
    const margin = 80 / scale;
    const vMinX = -ox / scale - margin;
    const vMaxX = (width - ox) / scale + margin;
    const vMinY = -oy / scale - margin;
    const vMaxY = (height - oy) / scale + margin;

    const fitAllScale = this.fitBuildScale() > 0 ? fitTransform(this.tree().bounds, width, height, FIT_PADDING).scale : 0.01;
    const zoomNorm = clamp((scale - fitAllScale) / Math.max(0.0001, 0.3 - fitAllScale), 0, 1);

    const inView = (b: Bounds) =>
      b.maxX >= vMinX && b.minX <= vMaxX && b.maxY >= vMinY && b.minY <= vMaxY;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // --- Unallocated edges ---
    ctx.beginPath();
    for (const e of scene.edges) {
      if (e.allocated || !inView(e.bounds)) continue;
      traceEdge(ctx, e, view);
    }
    ctx.strokeStyle = `rgba(154, 136, 106, ${(0.1 + 0.28 * zoomNorm).toFixed(3)})`;
    ctx.lineWidth = clamp(9 * scale, 0.5, 2.5);
    ctx.stroke();

    // --- Allocated edges (glow + core), coloured per weapon set ---
    const allocatedByWeaponSet = new Map<number | null, EdgeShape[]>();
    for (const e of scene.edges) {
      if (!e.allocated || !inView(e.bounds)) continue;
      const list = allocatedByWeaponSet.get(e.weaponSet);
      if (list) list.push(e);
      else allocatedByWeaponSet.set(e.weaponSet, [e]);
    }
    const edgeWidth = clamp(15 * scale, 1.5, 5.5);
    for (const [weaponSet, edges] of allocatedByWeaponSet) {
      ctx.beginPath();
      for (const e of edges) traceEdge(ctx, e, view);
      const color = weaponSet !== null ? weaponSetColor(weaponSet) : null;
      ctx.strokeStyle = color ? `${color}38` : 'rgba(232, 201, 122, 0.22)';
      ctx.lineWidth = edgeWidth * 2.8;
      ctx.stroke();
      ctx.strokeStyle = color ?? 'rgba(242, 216, 146, 0.95)';
      ctx.lineWidth = edgeWidth;
      ctx.stroke();
    }

    // --- Unallocated nodes ---
    const dotAlpha = 0.35 + 0.4 * zoomNorm;
    for (const n of scene.nodes) {
      if (n.allocated) continue;
      const sx = n.x * scale + ox;
      const sy = n.y * scale + oy;
      const rPx = n.radius * scale;
      if (sx < -rPx - 8 || sx > width + rPx + 8 || sy < -rPx - 8 || sy > height + rPx + 8) continue;

      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(rPx, MIN_DOT_RPX), 0, TAU);
      ctx.fillStyle = nodeColor(n);
      ctx.globalAlpha = dotAlpha;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // --- Allocated nodes ---
    for (const n of scene.nodes) {
      if (!n.allocated) continue;
      const sx = n.x * scale + ox;
      const sy = n.y * scale + oy;
      const rPx = n.radius * scale;
      if (sx < -rPx - 12 || sx > width + rPx + 12 || sy < -rPx - 12 || sy > height + rPx + 12) continue;
      const rr = Math.max(rPx, MIN_ALLOCATED_RPX);
      const wsColor = n.weaponSet !== null ? weaponSetColor(n.weaponSet) : null;

      // Soft halo so the build stands out at every zoom level (tinted for weapon-set nodes).
      ctx.beginPath();
      ctx.arc(sx, sy, rr + Math.max(2, rr * 0.4), 0, TAU);
      ctx.fillStyle = wsColor ? `${wsColor}38` : 'rgba(232, 201, 122, 0.16)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(sx, sy, rr, 0, TAU);
      ctx.fillStyle = wsColor ?? '#f0d58c';
      ctx.fill();
      ctx.lineWidth = Math.max(1, rr * 0.28);
      ctx.strokeStyle = wsColor ? 'rgba(16, 12, 8, 0.9)' : 'rgba(92, 68, 28, 0.9)';
      ctx.stroke();
    }

    // --- Hover / pinned rings ---
    const hovered = this.hovered();
    const pinned = this.pinned();
    if (pinned) {
      this.drawRing(ctx, pinned, view, 'rgba(255, 246, 214, 0.95)', 2);
    }
    if (hovered && hovered.node.id !== pinned?.node.id) {
      this.drawRing(ctx, hovered, view, 'rgba(255, 255, 255, 0.8)', 1.5);
    }
  }

  private drawRing(
    ctx: CanvasRenderingContext2D,
    rn: RenderNode,
    view: ViewTransform,
    color: string,
    width: number,
  ): void {
    const sx = rn.x * view.scale + view.offsetX;
    const sy = rn.y * view.scale + view.offsetY;
    const rPx = Math.max(rn.radius * view.scale, rn.allocated ? MIN_ALLOCATED_RPX : MIN_DOT_RPX);
    ctx.beginPath();
    ctx.arc(sx, sy, rPx + 4, 0, TAU);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function nodeColor(n: RenderNode): string {
  const flags = n.node.flags;
  if (flags.includes('keystone')) return '#e08a4a';
  if (flags.includes('jewelSocket')) return '#66c28a';
  if (n.node.ascendancyName) return flags.includes('notable') ? '#c58fe0' : '#9c7fb8';
  if (flags.includes('notable')) return '#7fa6d6';
  if (flags.includes('multipleChoiceVariant') || flags.includes('multipleChoice')) return '#d9b56a';
  if (flags.includes('attribute')) return '#a89c82';
  return '#8b8272';
}
