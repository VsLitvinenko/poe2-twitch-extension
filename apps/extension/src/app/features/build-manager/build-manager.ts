import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { type ChannelBuildDto, type SaveBuildRequest } from '@poe2-twitch/shared';
import { BuildManagerStore } from '../../core/build-manager-store';
import { TwitchService } from '../../core/twitch.service';
import { BuildForm, type BuildFormData } from './build-form/build-form';

function toFormData(build: ChannelBuildDto): BuildFormData {
  return {
    id: build.id,
    code: build.code,
    characterName: build.characterName ?? '',
    poeNinjaUrl: build.poeNinjaUrl ?? '',
    note: build.note ?? '',
    showNote: build.showNote,
  };
}

@Component({
  selector: 'app-build-manager',
  imports: [BuildForm],
  templateUrl: './build-manager.html',
  styleUrl: './build-manager.scss',
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuildManager {
  protected readonly store = inject(BuildManagerStore);
  protected readonly twitch = inject(TwitchService);

  protected readonly form = signal<BuildFormData | null>(null);
  protected readonly deleteTarget = signal<ChannelBuildDto | null>(null);

  /** Live Config (dashboard) edits the active build inline; Config view allows full CRUD. */
  protected readonly live = computed(() => this.twitch.view() === 'dashboard');

  protected readonly activeBuild = computed(() => this.store.activeBuild());
  protected readonly activeForm = computed<BuildFormData | null>(() => {
    const build = this.activeBuild();
    return build ? toFormData(build) : null;
  });

  protected openCreate(): void {
    this.store.clearActionError();
    this.form.set({
      id: null,
      code: '',
      characterName: '',
      poeNinjaUrl: '',
      note: '',
      showNote: false,
    });
  }

  protected openEdit(build: ChannelBuildDto): void {
    this.store.clearActionError();
    this.form.set(toFormData(build));
  }

  protected closeForm(): void {
    if (this.store.saving()) return;
    this.form.set(null);
    this.store.clearActionError();
  }

  protected save(request: SaveBuildRequest): void {
    if (this.store.saving()) return;
    this.store.clearActionError();

    if (this.live()) {
      const active = this.activeBuild();
      if (!active) return;
      this.store.update(active.id, request);
      return;
    }

    const form = this.form();
    if (!form) return;
    const onSaved = () => this.form.set(null);
    if (form.id) {
      this.store.update(form.id, request, onSaved);
    } else {
      this.store.create(request, onSaved);
    }
  }

  protected activate(build: ChannelBuildDto): void {
    if (build.isActive || this.store.pendingBuildId()) return;
    this.store.clearActionError();
    this.store.activate(build.id);
  }

  protected askDelete(build: ChannelBuildDto): void {
    this.store.clearActionError();
    this.deleteTarget.set(build);
  }

  protected cancelDelete(): void {
    this.deleteTarget.set(null);
  }

  protected confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleteTarget.set(null);
    this.store.remove(target.id);
  }

  protected buildTitle(build: ChannelBuildDto): string {
    if (build.characterName) return build.characterName;
    const summary = build.summary;
    return summary.ascendancy ? `${summary.className} · ${summary.ascendancy}` : summary.className;
  }

  protected buildMeta(build: ChannelBuildDto): string {
    const summary = build.summary;
    const parts: string[] = [];
    if (build.characterName) {
      parts.push(
        summary.ascendancy
          ? `${summary.className} · ${summary.ascendancy}`
          : summary.className,
      );
    }
    parts.push(`Level ${summary.level}`);
    if (summary.mainSkillName) parts.push(summary.mainSkillName);
    return parts.join(' · ');
  }

  protected updatedLabel(build: ChannelBuildDto): string {
    const date = new Date(build.updatedAt);
    return Number.isNaN(date.getTime()) ? build.updatedAt : date.toLocaleString();
  }

  protected onEscape(): void {
    if (this.deleteTarget()) {
      this.cancelDelete();
      return;
    }
    if (this.form()) this.closeForm();
  }
}
