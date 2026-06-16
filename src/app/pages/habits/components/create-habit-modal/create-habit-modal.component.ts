import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton,
  IonContent, IonIcon, IonSpinner,
} from '@ionic/angular/standalone';
import { ModalController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  arrowBackOutline, barbellOutline, briefcaseOutline, bookOutline,
  cashOutline, leafOutline, notificationsOutline,
} from 'ionicons/icons';
import { HabitsStore } from '../../../../store/habits.store';
import { CreateHabitDto, HabitWithCompletion } from '../../../../core/services/habits/habits.service';
import { HABIT_CATEGORIES, CategoryKey } from '../../habits.constants';

@Component({
  selector: 'app-create-habit-modal',
  templateUrl: 'create-habit-modal.component.html',
  styleUrls: ['create-habit-modal.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    IonHeader, IonToolbar, IonTitle, IonButtons, IonButton,
    IonContent, IonIcon, IonSpinner,
  ],
})
export class CreateHabitModalComponent {
  private modalCtrl = inject(ModalController);
  private habitsStore = inject(HabitsStore);

  habitToEdit = input<HabitWithCompletion | null>(null);
  isEditMode = computed(() => !!this.habitToEdit());

  categories = HABIT_CATEGORIES;
  days = signal([true, true, true, true, true, true, true]);
  dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  isSubmitting = signal(false);

  form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(1)] }),
    category: new FormControl<CategoryKey>('health', { nonNullable: true }),
    reminderOn: new FormControl(false, { nonNullable: true }),
    scheduledTime: new FormControl<string | null>(null),
  });

  constructor() {
    addIcons({ arrowBackOutline, barbellOutline, briefcaseOutline, bookOutline, cashOutline, leafOutline, notificationsOutline });

    effect(() => {
      const habit = this.habitToEdit();
      if (!habit) return;
      this.form.patchValue({
        title: habit.title ?? '',
        category: (habit.color as CategoryKey) ?? 'health',
        reminderOn: !!habit.scheduled_time,
        scheduledTime: habit.scheduled_time ?? null,
      });
      this.days.set(
        habit.frequency === 'daily'
          ? [true, true, true, true, true, true, true]
          : [false, false, false, false, false, false, false]
      );
    });
  }

  get isEveryday(): boolean {
    return this.days().every(Boolean);
  }

  toggleDay(index: number): void {
    this.days.update(d => d.map((v, i) => i === index ? !v : v));
  }

  async dismiss(): Promise<void> {
    await this.modalCtrl.dismiss(null);
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid || this.isSubmitting()) return;
    this.isSubmitting.set(true);

    const dto: CreateHabitDto = {
      title: this.form.controls.title.value,
      color: this.form.controls.category.value,
      frequency: this.isEveryday ? 'daily' : 'weekly',
      scheduled_time: this.form.controls.reminderOn.value
        ? this.form.controls.scheduledTime.value
        : null,
      description: null,
      category_id: null,
    };

    try {
      if (this.isEditMode()) {
        await this.habitsStore.updateHabit(this.habitToEdit()!.id, dto);
        await this.modalCtrl.dismiss({ updated: true });
      } else {
        await this.habitsStore.createHabit(dto);
        await this.modalCtrl.dismiss({ created: true });
      }
    } catch {
      this.isSubmitting.set(false);
    }
  }
}
