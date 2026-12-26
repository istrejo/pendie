import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  OnInit,
  Signal,
  signal,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { IonIcon, IonContent, IonCheckbox } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { ModalController, ToastController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { calendarOutline, repeatOutline, addOutline, trashOutline, closeOutline, checkmarkOutline } from 'ionicons/icons';
import { format } from '@formkit/tempo';
import { LocaleService } from '../../../../core/services/locale/locale.service';
import { AppHeaderComponent } from '../../../../shared/components/app-header/app-header.component';
import { formatDuration, toLocalDateString, toMinutes, toTimeString } from '../../../../shared/utils/time.util';
import { CalendarStore } from '../../../../store/calendar.store';
import { HabitsStore } from '../../../../store/habits.store';
import { DeleteTaskService } from '../../services/delete-task.service';
import { DEFAULT_TASK_MINUTES, findFreeSlots } from '../../utils/build-timeline';
import { TasksStore } from '../../../../store/tasks.store';
import { CreateTaskService } from '../../services/create-task.service';
import { FrequencyPanelComponent } from './frequency-panel/frequency-panel.component';
import { DAY_CONFIG, DayConfig } from '../../../../shared/utils/recurrence-days.util';

type TaskFrequency = 'daily';
type PanelOption = 'none' | 'daily' | 'specific';

type SubtaskGroup = FormGroup<{
  id: FormControl<string | null>;
  title: FormControl<string>;
  is_completed: FormControl<boolean>;
}>;

@Component({
  selector: 'app-create-task-sheet',
  templateUrl: 'create-task-sheet.component.html',
  styleUrls: ['create-task-sheet.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AppHeaderComponent, ReactiveFormsModule, IonIcon, IonContent, IonCheckbox, FrequencyPanelComponent, TranslatePipe,
  ],
  providers: [CreateTaskService],
})
export class CreateTaskSheetComponent implements OnInit {
  private modalCtrl = inject(ModalController);
  protected store = inject(TasksStore);
  private createTaskService = inject(CreateTaskService);
  private habitsStore = inject(HabitsStore);
  private calendarStore = inject(CalendarStore);
  private deleteTaskService = inject(DeleteTaskService);
  private toast = inject(ToastController);
  protected locale = inject(LocaleService);

  private subtaskInputs = viewChildren<ElementRef<HTMLInputElement>>('subtaskInput');
  private alreadySaved = false;

  /** Set through ModalController componentProps. */
  prefillDate: string | null = null;
  prefillTime: string | null = null;

  protected readonly today = format(new Date(), 'YYYY-MM-DD');
  protected readonly DAYS: DayConfig[] = DAY_CONFIG;
  protected readonly DURATIONS = [15, 30, 60, 120];
  protected readonly PRIORITIES = ['low', 'medium', 'high'] as const;
  protected readonly formatDuration = formatDuration;

  form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
    due_date: new FormControl<string | null>(this.today),
    frequency: new FormControl<TaskFrequency | null>(null),
    recurrence_days: new FormControl<number | null>(null),
    priority: new FormControl<'high' | 'medium' | 'low'>('medium', { nonNullable: true }),
    tag: new FormControl('', { nonNullable: true }),
    is_completed: new FormControl(false, { nonNullable: true }),
    scheduled_time: new FormControl<string | null>(null),
    duration_minutes: new FormControl<number | null>(null),
    subtasks: new FormArray<SubtaskGroup>([]),
  });

  protected saveFailed = signal(false);
  protected isSaving = signal(false);
  protected showMore = signal(false);
  private values = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });

  /** Only the day shown behind the sheet is loaded, so other dates get no suggestions. */
  protected slots = computed(() => {
    const { due_date, frequency, duration_minutes } = this.values();
    const date = this.store.selectedDate();
    // Undated and repeating tasks also show up on the loaded day
    if (due_date && !frequency && due_date !== toLocalDateString(date)) return [];
    const editingId = this.store.editingTask()?.id;
    return findFreeSlots(
      {
        tasks: this.store.todayTasks().filter((t) => t.id !== editingId),
        habits: this.habitsStore.todayHabits(),
        events: this.calendarStore.events(),
        date,
        now: new Date(),
      },
      duration_minutes ?? DEFAULT_TASK_MINUTES,
    ).map((slot) => ({ ...slot, time: toTimeString(slot.start) }));
  });

  protected timeLabel = computed(() => {
    const time = this.values().scheduled_time;
    return time ? this.locale.time(toMinutes(time)) : null;
  });

  protected dateLabel = computed(() => {
    const due = this.values().due_date;
    if (!due || due === this.today) return this.locale.text('today.task_sheet.today');
    const [y, m, d] = due.split('-').map(Number);
    return this.locale.dayTitle(new Date(y, m - 1, d));
  });

  protected showFrequencyPanel = signal(false);
  protected panelOption = signal<PanelOption>('none');

  protected frequencyLabel!: Signal<string>;

  private frequencyValue!: Signal<TaskFrequency | null | undefined>;
  private recurrenceDaysValue!: Signal<number | null | undefined>;

  constructor() {
    addIcons({ calendarOutline, repeatOutline, addOutline, trashOutline, closeOutline, checkmarkOutline });

    this.frequencyValue = toSignal(this.form.controls.frequency.valueChanges, {
      initialValue: this.form.controls.frequency.value,
    });
    this.recurrenceDaysValue = toSignal(this.form.controls.recurrence_days.valueChanges, {
      initialValue: this.form.controls.recurrence_days.value,
    });
    this.frequencyLabel = computed(() =>
      this.createTaskService.getFrequencyLabel(this.frequencyValue(), this.recurrenceDaysValue())
    );
  }

  ngOnInit(): void {
    const t = this.store.editingTask();
    if (t) {
      this.form.patchValue({
        title: t.title,
        description: t.description ?? '',
        // The column is a timestamp; the form works with plain dates
        due_date: t.due_date?.slice(0, 10) ?? null,
        frequency: (t.frequency as TaskFrequency) ?? null,
        recurrence_days: t.recurrence_days ?? null,
        priority: (t.priority as 'high' | 'medium' | 'low') ?? 'medium',
        tag: t.tag ?? '',
        is_completed: t.is_completed,
        scheduled_time: this.prefillTime ?? t.scheduled_time?.slice(0, 5) ?? null,
        duration_minutes: t.duration_minutes ?? null,
      });
      for (const sub of t.subtasks ?? []) {
        this.subtasks.push(this.makeSubtaskGroup(sub.id, sub.title, sub.is_completed));
      }
      this.showMore.set(!!t.description || !!t.subtasks?.length || !!t.frequency);
      // A time chosen in the timeline is a change the user still has to save
      if (this.prefillTime) this.form.markAsDirty();
      else this.form.markAsPristine();
    } else {
      this.form.patchValue({ due_date: this.prefillDate ?? this.today, scheduled_time: this.prefillTime });
    }
  }

  async ionViewWillLeave(): Promise<void> {
    if (this.alreadySaved) return;
    if (!this.form.dirty) return;
    if (!this.form.controls.title.value.trim()) return;
    try {
      await this.createTaskService.save(this.form.getRawValue(), this.store.editingTask());
    } catch {
      const toast = await this.toast.create({
        message: this.locale.text('today.task_sheet.save_error'),
        duration: 5000,
      });
      await toast.present();
    }
  }

  get subtasks(): FormArray<SubtaskGroup> {
    return this.form.get('subtasks') as FormArray<SubtaskGroup>;
  }

  get isEditing(): boolean {
    return this.store.editingTask() !== null;
  }

  setDueDate(): void {
    const current = this.form.controls.due_date.value;
    this.form.controls.due_date.setValue(current ? null : (this.prefillDate ?? this.today));
    this.form.markAsDirty();
  }

  setTime(time: string | null): void {
    this.form.controls.scheduled_time.setValue(time || null);
    this.form.markAsDirty();
  }

  toggleDuration(minutes: number): void {
    const control = this.form.controls.duration_minutes;
    control.setValue(control.value === minutes ? null : minutes);
    this.form.markAsDirty();
  }

  setPriority(priority: 'low' | 'medium' | 'high'): void {
    this.form.controls.priority.setValue(priority);
    this.form.markAsDirty();
  }

  protected isSlot(time: string | null): boolean {
    return this.slots().some((slot) => slot.time === time);
  }

  async close(): Promise<void> {
    await this.modalCtrl.dismiss(null, 'cancel');
  }

  async deleteTask(): Promise<void> {
    const task = this.store.editingTask();
    if (!task || !(await this.deleteTaskService.confirmAndDelete(task.id))) return;
    // Skip the save on close: it would write to a task that no longer exists
    this.alreadySaved = true;
    await this.modalCtrl.dismiss(null, 'deleted');
  }

  openFrequencyPanel(): void {
    const freq = this.form.controls.frequency.value;
    const due = this.form.controls.due_date.value;

    if (freq === 'daily') {
      this.panelOption.set('daily');
    } else if (due && due !== this.today) {
      this.panelOption.set('specific');
    } else {
      this.panelOption.set('none');
    }

    this.showFrequencyPanel.set(true);
  }

  closeFrequencyPanel(): void {
    this.showFrequencyPanel.set(false);
  }

  selectPanelOption(option: PanelOption): void {
    this.panelOption.set(option);

    if (option === 'none') {
      this.form.controls.frequency.setValue(null);
      this.form.controls.recurrence_days.setValue(null);
    } else if (option === 'daily') {
      this.form.controls.frequency.setValue('daily');
      if (!this.form.controls.recurrence_days.value) {
        this.form.controls.recurrence_days.setValue(127);
      }
    } else if (option === 'specific') {
      this.form.controls.frequency.setValue(null);
      this.form.controls.recurrence_days.setValue(null);
    }

    this.form.markAsDirty();
  }

  toggleDay(bit: number): void {
    const next = this.createTaskService.toggleDay(this.form.controls.recurrence_days.value, bit);
    this.form.controls.recurrence_days.setValue(next);
    this.form.markAsDirty();
  }

  isDaySelected(bit: number): boolean {
    return this.createTaskService.isDaySelected(this.recurrenceDaysValue() ?? null, bit);
  }

  onSpecificDateChange(event: CustomEvent): void {
    const value = event.detail.value as string;
    if (value) {
      this.form.controls.due_date.setValue(value.split('T')[0]);
      this.form.markAsDirty();
    }
  }

  addSubtask(): void {
    this.subtasks.push(this.makeSubtaskGroup(null, '', false));
    setTimeout(() => {
      const inputs = this.subtaskInputs();
      inputs[inputs.length - 1]?.nativeElement.focus();
    });
  }

  async deleteSubtask(index: number, id: string | null): Promise<void> {
    if (id) await this.createTaskService.deleteSubtask(id);
    this.subtasks.removeAt(index);
  }

  async onSubtaskToggle(ctrl: SubtaskGroup): Promise<void> {
    const id = ctrl.controls.id.value;
    if (!id) return;
    await this.createTaskService.toggleSubtaskCompletion(id, ctrl.controls.is_completed.value);
  }

  async completeAndSave(): Promise<void> {
    this.form.controls.is_completed.setValue(true);
    await this.save();
    if (this.saveFailed()) this.form.controls.is_completed.setValue(false);
  }

  async save(): Promise<void> {
    if (this.form.invalid || this.isSaving()) return;
    this.isSaving.set(true);
    this.saveFailed.set(false);
    try {
      const task = await this.createTaskService.save(this.form.getRawValue(), this.store.editingTask());
      this.alreadySaved = true;
      await this.modalCtrl.dismiss(task, 'confirm');
    } catch {
      this.saveFailed.set(true);
    } finally {
      this.isSaving.set(false);
    }
  }

  private makeSubtaskGroup(id: string | null, title: string, is_completed: boolean): SubtaskGroup {
    return new FormGroup({
      id: new FormControl<string | null>(id),
      title: new FormControl(title, { nonNullable: true }),
      is_completed: new FormControl(is_completed, { nonNullable: true }),
    });
  }
}
