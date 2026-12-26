import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SlicePipe } from '@angular/common';
import {
  ReactiveFormsModule,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonIcon,
  IonSpinner,
  IonToggle,
} from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { ModalController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  arrowBackOutline,
  barbellOutline,
  briefcaseOutline,
  bookOutline,
  cashOutline,
  leafOutline,
  notificationsOutline,
} from 'ionicons/icons';
import { HabitsStore } from '../../../../store/habits.store';
import {
  CreateHabitDto,
  HabitWeek,
} from '../../../../core/services/habits/habits.service';
import { HABIT_CATEGORIES, CategoryKey } from '../../habits.constants';
import {
  ALL_DAYS,
  DAY_CONFIG,
  isDaySelected as isDayBitSelected,
  toggleDay as toggleDayBit,
} from '../../../../shared/utils/recurrence-days.util';

@Component({
  selector: 'app-create-habit-modal',
  templateUrl: 'create-habit-modal.component.html',
  styleUrls: ['create-habit-modal.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    SlicePipe,
    TranslatePipe,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonIcon,
    IonSpinner,
    IonToggle,
  ],
})
export class CreateHabitModalComponent {
  private modalCtrl = inject(ModalController);
  private habitsStore = inject(HabitsStore);

  private _habitToEdit = signal<HabitWeek | null>(null);
  isEditMode = computed(() => !!this._habitToEdit());

  // ModalController sets componentProps directly as properties (bypasses Angular input binding)
  set habitToEdit(value: HabitWeek | null) {
    this._habitToEdit.set(value ?? null);
  }

  categories = HABIT_CATEGORIES;
  protected readonly DAYS = DAY_CONFIG;
  recurrenceDays = signal<number>(ALL_DAYS);
  isSubmitting = signal(false);
  saveFailed = signal(false);

  form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(1)],
    }),
    category: new FormControl<CategoryKey>('health', { nonNullable: true }),
    reminderOn: new FormControl(false, { nonNullable: true }),
    scheduledTime: new FormControl<string | null>(null),
  });

  constructor() {
    addIcons({
      arrowBackOutline,
      barbellOutline,
      briefcaseOutline,
      bookOutline,
      cashOutline,
      leafOutline,
      notificationsOutline,
    });

    // The hint shows 08:00; without this the reminder was saved empty
    this.form.controls.reminderOn.valueChanges.pipe(takeUntilDestroyed()).subscribe((on) => {
      if (on && !this.form.controls.scheduledTime.value) this.form.controls.scheduledTime.setValue('08:00');
    });

    effect(() => {
      const habit = this._habitToEdit();
      if (!habit) return;
      this.form.patchValue({
        title: habit.title ?? '',
        category: (habit.color as CategoryKey) ?? 'health',
        scheduledTime: habit.scheduled_time?.slice(0, 5) ?? null,
        reminderOn: !!habit.scheduled_time,
      });
      this.recurrenceDays.set(habit.recurrence_days ?? ALL_DAYS);
    });
  }

  get isEveryday(): boolean {
    return this.recurrenceDays() === ALL_DAYS;
  }

  isDaySelected(bit: number): boolean {
    return isDayBitSelected(this.recurrenceDays(), bit);
  }

  toggleDay(bit: number): void {
    this.recurrenceDays.update((current) => toggleDayBit(current, bit));
  }

  async dismiss(): Promise<void> {
    await this.modalCtrl.dismiss(null);
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid || this.isSubmitting()) return;
    this.isSubmitting.set(true);
    this.saveFailed.set(false);

    const dto: CreateHabitDto = {
      title: this.form.controls.title.value,
      color: this.form.controls.category.value,
      recurrence_days: this.recurrenceDays(),
      scheduled_time: this.form.controls.reminderOn.value
        ? this.form.controls.scheduledTime.value
        : null,
      description: null,
      category_id: null,
    };

    try {
      if (this.isEditMode()) {
        await this.habitsStore.updateHabit(this._habitToEdit()!.id, dto);
        await this.modalCtrl.dismiss({ updated: true });
      } else {
        await this.habitsStore.createHabit(dto);
        await this.modalCtrl.dismiss({ created: true });
      }
    } catch {
      this.saveFailed.set(true);
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
