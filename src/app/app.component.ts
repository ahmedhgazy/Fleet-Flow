import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastHost } from './shared/toast/toast-host.component';
import { LoadingBar } from './shared/loading/loading-bar.component';
import { ConfirmHostComponent } from './shared/ui/confirm-dialog/confirm-dialog.component';
import { ThemeService } from './core/theme/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastHost, LoadingBar, ConfirmHostComponent],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private theme = inject(ThemeService);
}
