import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  inject,
  viewChild,
} from '@angular/core';
import { BuildStore } from '../../core/build-store';
import { PobCodeService } from '../../core/pob-code.service';

@Component({
  selector: 'app-pob-code-tab',
  templateUrl: './pob-code-tab.html',
  styleUrl: './pob-code-tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PobCodeTab {
  protected readonly store = inject(BuildStore);
  protected readonly pobCode = inject(PobCodeService);
  private readonly codeArea = viewChild<ElementRef<HTMLTextAreaElement>>('codeArea');

  constructor() {
    // Focus and select the code as soon as the textarea appears (cached or freshly loaded).
    afterRenderEffect(() => {
      const code = this.pobCode.code();
      const area = this.codeArea()?.nativeElement;
      if (!area || code === null) return;
      this.focusAndSelect(area, code);
    });
  }

  protected onFocus(): void {
    const area = this.codeArea()?.nativeElement;
    if (!area) return;
    // Defer past mouseup so clicking into the textarea does not collapse the selection.
    setTimeout(() => {
      if (document.activeElement === area) {
        area.select();
      }
    });
  }

  protected retry(): void {
    void this.pobCode.retry();
  }

  private focusAndSelect(area: HTMLTextAreaElement, code: string): void {
    area.focus();
    area.setSelectionRange(0, code.length);
  }
}
