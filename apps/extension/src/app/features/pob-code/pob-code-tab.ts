import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { BuildStore } from '../../core/build-store';
import { PobCodeService } from '../../core/pob-code.service';

type CopyStatus = 'idle' | 'copied' | 'manual';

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

  protected readonly copyStatus = signal<CopyStatus>('idle');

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
    this.copyStatus.set('idle');
    this.pobCode.retry();
  }

  protected async copy(): Promise<void> {
    const area = this.codeArea()?.nativeElement;
    const code = this.pobCode.code();
    if (!area || code === null) return;

    this.focusAndSelect(area, code);

    // Legacy copy works synchronously inside the click gesture, even when the async
    // Clipboard API is blocked for a cross-origin iframe by Permissions-Policy.
    let copied = false;
    try {
      copied = typeof document.execCommand === 'function' && document.execCommand('copy');
    } catch {
      copied = false;
    }
    if (copied) {
      this.copyStatus.set('copied');
      return;
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        this.copyStatus.set('copied');
        return;
      }
    } catch {
      // Fall through to the selection fallback below.
    }

    this.focusAndSelect(area, code);
    this.copyStatus.set('manual');
  }

  private focusAndSelect(area: HTMLTextAreaElement, code: string): void {
    area.focus();
    area.setSelectionRange(0, code.length);
  }
}
