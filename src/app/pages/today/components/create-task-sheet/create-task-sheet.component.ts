import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnInit,
  viewChildren,
} from '@angular/core';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { IonIcon, IonSpinner, IonList, IonContent, IonCheckbox } from '@ionic/angular/standalone';
import { ModalController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  calendarOutline,
  repeatOutline,
  listOutline,
  addOutline,
  trashOutline,
} from 'ionicons/icons';
import { format } from '@formkit/tempo';
import { TasksStore } from '../../../../store/tasks.store';
import { TasksService } from '../../../../core/services/tasks/tasks.service';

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
  imports: [IonList, ReactiveFormsModule, IonIcon, IonSpinner, IonContent, IonCheckbox],
})
export class CreateTaskSheetComponent implements OnInit {
  private modalCtrl = inject(ModalController);
  protected store = inject(TasksStore);
  protected tasksService = inject(TasksService);

  private subtaskInputs = viewChildren<ElementRef<HTMLInputElement>>('subtaskInput');
  private alreadySaved = false;

  form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
    due_date: new FormControl<string | null>(null),
    priority: new FormControl<'high' | 'medium' | 'low'>('medium', { nonNullable: true }),
    tag: new FormControl('', { nonNullable: true }),
    is_completed: new FormControl(false, { nonNullable: true }),
    subtasks: new FormArray<SubtaskGroup>([]),
  });

  constructor() {
    addIcons({ calendarOutline, repeatOutline, listOutline, addOutline, trashOutline });
  }

  ngOnInit(): void {
    const t = this.store.editingTask();
    if (t) {
      this.form.patchValue({
        title: t.title,
        description: t.description ?? '',
        due_date: t.due_date ?? null,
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
    const today = format(new Date(), 'YYYY-MM-DD');
    const current = this.form.controls.due_date.value;
    this.form.controls.due_date.setValue(current === today ? null : today);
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
