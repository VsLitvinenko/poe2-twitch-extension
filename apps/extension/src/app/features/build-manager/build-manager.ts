import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  MAX_CHARACTER_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  type ChannelBuildDto,
  type SaveBuildRequest,
} from '@poe2-twitch/shared';
import { BuildManagerStore } from '../../core/build-manager-store';
import { TwitchService } from '../../core/twitch.service';

/** Form state of the create/edit build dialog. */
interface BuildForm {
  /** `null` when creating a new build. */
  id: string | null;
  code: string;
  characterName: string;
  poeNinjaUrl: string;
  note: string;
  showNote: boolean;
}

@Component({
  selector: 'app-build-manager',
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

  protected readonly maxCharacterName = MAX_CHARACTER_NAME_LENGTH;
  protected readonly maxNote = MAX_NOTE_LENGTH;

  protected readonly form = signal<BuildForm | null>(null);
  protected readonly deleteTarget = signal<ChannelBuildDto | null>(null);
  /** Validation message shown in the form before a request is sent. */
  protected readonly formError = signal<string | null>(null);

  /** Live Config (dashboard) only switches the active build; Config view allows full CRUD. */
  protected readonly live = computed(() => this.twitch.view() === 'dashboard');

  protected openCreate(): void {
    this.store.clearActionError();
    this.formError.set(null);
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
    this.formError.set(null);
    this.form.set({
      id: build.id,
      code: build.code,
      characterName: build.characterName ?? '',
      poeNinjaUrl: build.poeNinjaUrl ?? '',
      note: build.note ?? '',
      showNote: build.showNote,
    });
  }

  protected closeForm(): void {
    if (this.store.saving()) return;
    this.form.set(null);
    this.formError.set(null);
    this.store.clearActionError();
  }

  protected updateField<K extends keyof BuildForm>(field: K, value: BuildForm[K]): void {
    this.form.update((form) => (form ? { ...form, [field]: value } : form));
  }

  protected onInput(field: 'code' | 'characterName' | 'poeNinjaUrl' | 'note', event: Event): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement | null;
    if (!target) return;
    this.formError.set(null);
    this.updateField(field, target.value);
  }

  protected onShowNoteChange(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    if (target) this.updateField('showNote', target.checked);
  }

  protected save(): void {
    const form = this.form();
    if (!form || this.store.saving()) return;
    this.formError.set(null);
    this.store.clearActionError();

    if (!form.code.trim()) {
      this.formError.set('PoB code is required.');
      return;
    }
    const note = form.note.trim();
    if (form.showNote && !note) {
      this.formError.set('Add a note or uncheck "Show note to viewers".');
      return;
    }

    const request: SaveBuildRequest = {
      code: form.code,
      showNote: form.showNote,
    };
    const characterName = form.characterName.trim();
    if (characterName) request.characterName = characterName;
    const poeNinjaUrl = form.poeNinjaUrl.trim();
    if (poeNinjaUrl) request.poeNinjaUrl = poeNinjaUrl;
    if (note) request.note = note;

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
      parts.push(summary.ascendancy ? `${summary.className} · ${summary.ascendancy}` : summary.className);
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
