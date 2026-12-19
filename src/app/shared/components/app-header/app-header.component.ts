import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonHeader, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline, chevronDownOutline } from 'ionicons/icons';

export interface HeaderAction {
  id: string;
  icon: string;
  /** Accessible name, already translated. */
  label: string;
}

@Component({
  selector: 'app-header',
  templateUrl: 'app-header.component.html',
  styleUrls: ['app-header.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonHeader, IonIcon],
})
export class AppHeaderComponent {
  title = input.required<string>();
  /** When set, the title becomes a button with this hint as its accessible description. */
  titleHint = input<string>();
  /** When set, shows a back button with this accessible name. */
  backLabel = input<string>();
  actions = input<HeaderAction[]>([]);

  titleClick = output<MouseEvent>();
  back = output<void>();
  action = output<string>();

  constructor() {
    addIcons({ arrowBackOutline, chevronDownOutline });
  }
}
