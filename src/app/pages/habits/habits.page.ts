import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { IonContent, IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonIcon, IonButton } from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { ModalController } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { CdkDropList, CdkDrag, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { addIcons } from 'ionicons';
import { addOutline, optionsOutline, trashOutline } from 'ionicons/icons';
import { HabitsStore } from '../../store/habits.store';
import { HabitWeek } from '../../core/services/habits/habits.service';
import { AppHeaderComponent } from '../../shared/components/app-header/app-header.component';
import { HabitCardComponent } from './components/habit-card/habit-card.component';
import { LocaleService } from '../../core/services/locale/locale.service';
import { addDays, isSameDay, startOfWeek } from '../../shared/utils/time.util';
import { summarizeWeek } from './utils/week-stops';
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
    IonButton,
    CdkDropList,
    CdkDrag,
    AppHeaderComponent,
    HabitCardComponent,
    TranslatePipe,
  ],
})
export class HabitsPage {
  habitsStore = inject(HabitsStore);
  private modalCtrl = inject(ModalController);
  private router = inject(Router);

  private locale = inject(LocaleService);

  isDragging = signal(false);
  today = signal(new Date());

  summary = computed(() => summarizeWeek(this.habitsStore.week(), this.today()));
  weekdays = computed(() => {
    const monday = startOfWeek(this.today());
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i);
      return { letter: this.locale.weekday(date, 'narrow'), today: isSameDay(date, this.today()) };
    });
  });

  constructor() {
    addIcons({ addOutline, optionsOutline, trashOutline });
  }

  ionViewWillEnter(): void {
    this.today.set(new Date());
    void this.habitsStore.loadWeek();
  }

  async onDeleteHabit(habitId: string): Promise<void> {
    await this.habitsStore.deleteHabit(habitId);
  }

  onDrop(event: CdkDragDrop<HabitWeek[]>): void {
    const habits = [...this.habitsStore.week()];
    moveItemInArray(habits, event.previousIndex, event.currentIndex);
    this.habitsStore.reorderHabits(habits);
  }

  onDragStart(): void { this.isDragging.set(true); }
  onDragEnd(): void { this.isDragging.set(false); }

  onHeaderAction(id: string): void {
    if (id === 'add') void this.openCreateModal();
    else void this.router.navigate(['/tabs/settings']);
  }

  async openCreateModal(habitToEdit: HabitWeek | null = null): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: CreateHabitModalComponent,
      componentProps: { habitToEdit },
    });
    await modal.present();
  }
}
