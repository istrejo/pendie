import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { HabitsStore, HabitViewModel } from '../../../../store/habits.store';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { checkmarkOutline } from 'ionicons/icons';

@Component({
  selector: 'app-habits-section',
  templateUrl: 'habits-section.component.html',
  styleUrls: ['habits-section.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, TranslatePipe],
})
export class HabitsSectionComponent {
  private store = inject(HabitsStore);

  habits = input.required<HabitViewModel[]>();

  constructor() {
    addIcons({ checkmarkOutline });
  }

  onToggle(id: string): void {
    this.store.toggleHabitCompletion(id);
  }
}
