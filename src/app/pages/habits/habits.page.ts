import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { IonContent, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonIcon } from '@ionic/angular/standalone';
import { ModalController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, trashOutline } from 'ionicons/icons';
import { HabitsStore } from '../../store/habits.store';
import { AppHeaderComponent } from '../../shared/components/app-header/app-header.component';
import { WeeklyProgressChartComponent } from './components/weekly-progress-chart/weekly-progress-chart.component';
import { HabitCardComponent } from './components/habit-card/habit-card.component';
import { CreateHabitModalComponent } from './components/create-habit-modal/create-habit-modal.component';

@Component({
  selector: 'app-habits',
  templateUrl: 'habits.page.html',
  styleUrls: ['habits.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent,
    IonItem,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonIcon,
    AppHeaderComponent,
    WeeklyProgressChartComponent,
    HabitCardComponent,
  ],
})
export class HabitsPage implements OnInit {
  habitsStore = inject(HabitsStore);
  private modalCtrl = inject(ModalController);

  constructor() {
    addIcons({ addOutline, trashOutline });
  }

  ngOnInit(): void {
    this.habitsStore.loadHabitsForDate(new Date());
    this.habitsStore.loadWeeklyProgress();
  }

  async onToggleHabit(habitId: string): Promise<void> {
    await this.habitsStore.toggleHabitCompletion(habitId);
    this.habitsStore.loadWeeklyProgress();
  }

  async onDeleteHabit(habitId: string): Promise<void> {
    await this.habitsStore.deleteHabit(habitId);
  }

  async openCreateModal(): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: CreateHabitModalComponent,
    });
    await modal.present();
    const { data } = await modal.onWillDismiss();
    if (data?.created) {
      this.habitsStore.loadWeeklyProgress();
    }
  }
}
