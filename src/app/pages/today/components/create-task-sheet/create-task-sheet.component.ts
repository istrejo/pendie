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
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { IonIcon, IonList, IonContent, IonCheckbox, IonDatetime } from '@ionic/angular/standalone';
import { ModalController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  calendarOutline,
  repeatOutline,
  listOutline,
  addOutline,
  trashOutline,
  arrowBackOutline,
  checkmarkOutline,
  calendarNumberOutline,
} from 'ionicons/icons';
import { format } from '@formkit/tempo';
import { TasksStore } from '../../../../store/tasks.store';
import { TasksService } from '../../../../core/services/tasks/tasks.service';

type TaskFrequency = 'daily';
type PanelOption = 'none' | 'daily' | 'specific';

interface DayConfig {
  label: string;
  bit: number;
}

type SubtaskGroup = FormGroup<{
  id: FormControl<string | null>;
  title: FormControl<string>;
  is_completed: FormControl<boolean>;
}>;

const ALL_DAYS = 127;
const WEEKDAYS = 62;

@Component({
  selector: 'app-create-task-sheet',
  templateUrl: 'create-task-sheet.component.html',
  styleUrls: ['create-task-sheet.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonList, ReactiveFormsModule, IonIcon, IonContent, IonCheckbox, IonDatetime],
})
export class CreateTaskSheetComponent implements OnInit {
  private modalCtrl = inject(ModalController);
  protected store = inject(TasksStore);
  protected tasksService = inject(TasksService);

  private subtaskInputs = viewChildren<ElementRef<HTMLInputElement>>('subtaskInput');
  private alreadySaved = false;

  protected readonly today = format(new Date(), 'YYYY-MM-DD');

  protected readonly DAYS: DayConfig[] = [
    { label: 'Mon', bit: 2 },
    { label: 'Tue', bit: 4 },
    { label: 'Wed', bit: 8 },
    { label: 'Thu', bit: 16 },
    { label: 'Fri', bit: 32 },
    { label: 'Sat', bit: 64 },
    { label: 'Sun', bit: 1 },
  ];

  form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
    due_date: new FormControl<string | null>(this.today),
    frequency: new FormControl<TaskFrequency | null>(null),
    recurrence_days: new FormControl<number | null>(null),
    priority: new FormControl<'high' | 'medium' | 'low'>('medium', { nonNullable: true }),
    tag: new FormControl('', { nonNullable: true }),
    is_completed: new FormControl(false, { nonNullable: true }),
    subtasks: new FormArray<SubtaskGroup>([]),
  });

  protected showFrequencyPanel = signal(false);
  protected panelOption = signal<PanelOption>('none');

  protected frequencyLabel!: Signal<string>;

  private frequencyValue!: Signal<TaskFrequency | null | undefined>;
  private recurrenceDaysValue!: Signal<number | null | undefined>;

  constructor() {
    addIcons({ calendarOutline, repeatOutline, listOutline, addOutline, trashOutline, arrowBackOutline, checkmarkOutline, calendarNumberOutline });

    this.frequencyValue = toSignal(this.form.controls.frequency.valueChanges, {
      initialValue: this.form.controls.frequency.value,
    });
    this.recurrenceDaysValue = toSignal(this.form.controls.recurrence_days.valueChanges, {
      initialValue: this.form.controls.recurrence_days.value,
    });
    this.frequencyLabel = computed(() => {
      const freq = this.frequencyValue();
      if (freq === 'daily') {
        const days = this.recurrenceDaysValue() ?? ALL_DAYS;
        if (days === ALL_DAYS) return 'Every day';
        if (days === WEEKDAYS) return 'Mon – Fri';
        return 'Custom';
      }
      return 'Frequency';
    });
  }

  ngOnInit(): void {
    const t = this.store.editingTask();
    if (t) {
      this.form.patchValue({
        title: t.title,
        description: t.description ?? '',
        due_date: t.due_date ?? null,
        frequency: (t.frequency as TaskFrequency) ?? null,
        recurrence_days: t.recurrence_days ?? null,
        priority: (t.priority as 'high' | 'medium' | 'low') ?? 'medium',
        tag: t.tag ?? '',
        is_completed: t.is_completed,
      });
      for (const sub of t.subtasks ?? []) {
        this.subtasks.push(this.makeSubtaskGroup(sub.id, sub.title, sub.is_completed));
      }
    }
  }

  async ionViewWillLeave(): Promise<void> {
    if (this.alreadySaved) return;
    if (!this.form.dirty) return;
    if (!this.form.controls.title.value.trim()) return;
    await this.performSave();
  }

  get subtasks(): FormArray<SubtaskGroup> {
    return this.form.get('subtasks') as FormArray<SubtaskGroup>;
  }

  get isEditing(): boolean {
    return this.store.editingTask() !== null;
  }

  setDueDate(): void {
    const current = this.form.controls.due_date.value;
    this.form.controls.due_date.setValue(current === this.today ? null : this.today);
    this.form.markAsDirty();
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
        this.form.controls.recurrence_days.setValue(ALL_DAYS);
      }
    } else if (option === 'specific') {
      this.form.controls.frequency.setValue(null);
      this.form.controls.recurrence_days.setValue(null);
    }

    this.form.markAsDirty();
  }

  toggleDay(bit: number): void {
    const current = this.form.controls.recurrence_days.value ?? ALL_DAYS;
    this.form.controls.recurrence_days.setValue(current ^ bit);
    this.form.markAsDirty();
  }

  isDaySelected(bit: number): boolean {
    return ((this.recurrenceDaysValue() ?? 0) & bit) !== 0;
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
    if (id) await this.tasksService.deleteTask(id);
    this.subtasks.removeAt(index);
  }

  async onSubtaskToggle(ctrl: SubtaskGroup): Promise<void> {
    const id = ctrl.controls.id.value;
    if (!id) return;
    await this.tasksService.updateTask(id, { is_completed: ctrl.controls.is_completed.value });
  }

  async completeAndSave(): Promise<void> {
    this.form.controls.is_completed.setValue(true);
    await this.save();
  }

  async save(): Promise<void> {
    if (this.form.invalid) return;
    this.alreadySaved = true;
    await this.performSave();
    await this.modalCtrl.dismiss(null, 'confirm');
  }

  private async performSave(): Promise<void> {
    const { subtasks, ...dto } = this.form.getRawValue();
    const editing = this.store.editingTask();

    if (editing) {
      await this.store.updateTask(editing.id, dto);
      const newSubtasks = subtasks.filter(s => s.id === null && s.title.trim().length > 0);
      for (const sub of newSubtasks) {
        await this.tasksService.createTask({
          title: sub.title.trim(),
          parent_id: editing.id,
          is_completed: sub.is_completed,
        });
      }
      this.store.setEditingTask(null);
      return;
    }

    const task = await this.store.createTask(dto);
    const nonBlank = subtasks.filter(s => s.title?.trim().length > 0);
    for (const sub of nonBlank) {
      await this.tasksService.createTask({
        title: sub.title.trim(),
        parent_id: task.id,
        is_completed: sub.is_completed,
      });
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
