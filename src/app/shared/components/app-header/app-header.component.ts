import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon } from '@ionic/angular/standalone';

@Component({
  selector: 'app-header',
  templateUrl: 'app-header.component.html',
  styleUrls: ['app-header.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon],
})
export class AppHeaderComponent {
  title = input.required<string>();
  startIcon = input<string>();
  endIcon = input<string>();

  startClick = output<MouseEvent>();
  endClick = output<void>();
}
