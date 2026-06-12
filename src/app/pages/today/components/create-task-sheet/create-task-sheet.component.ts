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
import { CreateTaskService } from '../../services/create-task.service';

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

@Component({
  selector: 'app-create-task-sheet',
  templateUrl: 'create-task-sheet.component.html',
  styleUrls: ['create-task-sheet.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonList, ReactiveFormsModule, IonIcon, IonContent, IonCheckbox, IonDatetime],
  providers: [CreateTaskService],
})
export class CreateTaskSheetComponent implements OnInit {
  private modalCtrl = inject(ModalController);
  protected store = inject(TasksStore);
  private createTaskService = inject(CreateTaskService);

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
    await this.createTaskService.save(this.form.getRawValue(), this.store.editingTask());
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
  }

  async save(): Promise<void> {
    if (this.form.invalid) return;
    this.alreadySaved = true;
    const task = await this.createTaskService.save(this.form.getRawValue(), this.store.editingTask());
    await this.modalCtrl.dismiss(task, 'confirm');
  }

  private makeSubtaskGroup(id: string | null, title: string, is_completed: boolean): SubtaskGroup {
    return new FormGroup({
      id: new FormControl<string | null>(id),
      title: new FormControl(title, { nonNullable: true }),
      is_completed: new FormControl(is_completed, { nonNullable: true }),
    });
  }
}
