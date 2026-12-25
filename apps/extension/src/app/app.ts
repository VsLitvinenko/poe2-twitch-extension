import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BuildManager } from './features/build-manager/build-manager';
import { BuildPanel } from './features/build-panel/build-panel';
import { BuildStore } from './core/build-store';
import { TwitchService } from './core/twitch.service';

@Component({
  selector: 'app-root',
  imports: [BuildPanel, BuildManager],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly store = inject(BuildStore);
  protected readonly twitch = inject(TwitchService);
}
