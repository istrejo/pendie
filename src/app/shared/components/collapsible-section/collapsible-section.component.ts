import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronUpOutline } from 'ionicons/icons';

@Component({
  selector: 'app-collapsible-section',
  templateUrl: 'collapsible-section.component.html',
  styleUrls: ['collapsible-section.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon],
})
export class CollapsibleSectionComponent {
  title = input.required<string>();
  icon = input.required<string>();
  iconColor = input<string>('primary');
  initiallyOpen = input<boolean>(true);

  isOpen = signal(true);

  iconColorVar = computed(() => {
    switch (this.iconColor()) {
      case 'primary':
        return 'var(--ion-color-primary)';
      case 'secondary':
        return 'var(--ion-color-secondary)';
      case 'tertiary':
        return 'var(--color-tertiary)';
      default:
        return 'var(--ion-color-primary)';
    }
  });

  constructor() {
    addIcons({ chevronUpOutline });
  }

  toggle(): void {
    this.isOpen.set(!this.isOpen());
  }
}
