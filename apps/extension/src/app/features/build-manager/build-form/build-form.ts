import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { FormField, disabled, form, maxLength, submit, validate } from '@angular/forms/signals';
import {
  MAX_CHARACTER_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  type SaveBuildRequest,
} from '@poe2-twitch/shared';

/** Form state of the create/edit build form. */
export interface BuildFormData {
  /** `null` when creating a new build. */
  id: string | null;
  code: string;
  characterName: string;
  note: string;
  showNote: boolean;
}

@Component({
  selector: 'app-build-form',
  imports: [FormField],
  templateUrl: './build-form.html',
  styleUrl: './build-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuildForm {
  /** Initial values of the form; changing the input resets the model. */
  readonly data = input.required<BuildFormData>();
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly showCancel = input(false);

  readonly save = output<SaveBuildRequest>();
  readonly cancel = output<void>();

  protected readonly maxNote = MAX_NOTE_LENGTH;

  /** Form model linked to `data`, so a saved/reloaded build refreshes the fields. */
  protected readonly model = linkedSignal<BuildFormData>(() => ({ ...this.data() }));

  protected readonly buildForm = form(this.model, (path) => {
    validate(path.code, ({ value }) => {
      if (!value().trim()) {
        return { kind: 'required', message: 'PoB code is required.' };
      }
      return null;
    });
    maxLength(path.characterName, MAX_CHARACTER_NAME_LENGTH, {
      message: `Character name must be at most ${MAX_CHARACTER_NAME_LENGTH} characters.`,
    });
    maxLength(path.note, MAX_NOTE_LENGTH, {
      message: `Note must be at most ${MAX_NOTE_LENGTH} characters.`,
    });
    validate(path.note, ({ value, valueOf }) => {
      if (valueOf(path.showNote) && !value().trim()) {
        return {
          kind: 'required-with-note',
          message: 'Add a note or uncheck "Show note to viewers".',
        };
      }
      return null;
    });

    disabled(path.code, { when: () => this.saving() });
    disabled(path.characterName, { when: () => this.saving() });
    disabled(path.note, { when: () => this.saving() });
    disabled(path.showNote, { when: () => this.saving() });
  });

  protected readonly hasChanges = computed(() => {
    const initial = this.data();
    const current = this.model();
    return (
      current.code !== initial.code ||
      current.characterName !== initial.characterName ||
      current.note !== initial.note ||
      current.showNote !== initial.showNote
    );
  });

  /** Save is available only when the form is valid and the user changed something. */
  protected readonly canSave = computed(
    () => this.buildForm().valid() && this.hasChanges() && !this.saving(),
  );

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.saving()) return;

    void submit(this.buildForm, {
      action: async () => {
        const value = this.model();
        const note = value.note.trim();
        const request: SaveBuildRequest = {
          code: value.code,
          showNote: value.showNote,
        };
        const characterName = value.characterName.trim();
        if (characterName) request.characterName = characterName;
        if (note) request.note = note;
        this.save.emit(request);
      },
      onInvalid: (field) => {
        field().errorSummary()[0]?.fieldTree().focusBoundControl();
      },
    });
  }

  protected close(): void {
    if (this.saving()) return;
    this.cancel.emit();
  }
}
