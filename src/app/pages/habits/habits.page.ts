import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { IonContent, IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonIcon } from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { ModalController } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { CdkDropList, CdkDrag, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { addIcons } from 'ionicons';
import { addOutline, optionsOutline, trashOutline } from 'ionicons/icons';
import { HabitsStore } from '../../store/habits.store';
import { HabitWithCompletion } from '../../core/services/habits/habits.service';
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
    IonList,
    IonItem,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonIcon,
    CdkDropList,
    CdkDrag,
    AppHeaderComponent,
    WeeklyProgressChartComponent,
    HabitCardComponent,
    TranslatePipe,
  ],
})
export class HabitsPage implements OnInit {
  habitsStore = inject(HabitsStore);
  private modalCtrl = inject(ModalController);
  private router = inject(Router);

  isDragging = signal(false);

  constructor() {
    addIcons({ addOutline, optionsOutline, trashOutline });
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

  onDrop(event: CdkDragDrop<HabitWithCompletion[]>): void {
    const habits = [...this.habitsStore.todayHabits()];
    moveItemInArray(habits, event.previousIndex, event.currentIndex);
    this.habitsStore.reorderHabits(habits);
  }

  onDragStart(): void { this.isDragging.set(true); }
  onDragEnd(): void { this.isDragging.set(false); }

  onHeaderAction(id: string): void {
    if (id === 'add') void this.openCreateModal();
    else void this.router.navigate(['/tabs/settings']);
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

  async onEditHabit(habit: HabitWithCompletion): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: CreateHabitModalComponent,
      componentProps: { habitToEdit: habit },
    });
    await modal.present();
    const { data } = await modal.onWillDismiss();
    if (data?.updated) {
      this.habitsStore.loadWeeklyProgress();
    }
  }
}
