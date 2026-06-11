import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { IonIcon, IonSpinner, IonList, IonContent } from '@ionic/angular/standalone';
import { ModalController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  calendarOutline,
  repeatOutline,
  listOutline,
  addOutline,
} from 'ionicons/icons';
import { format } from '@formkit/tempo';
import { TasksStore } from '../../../../store/tasks.store';
import { TasksService } from '../../../../core/services/tasks/tasks.service';

@Component({
  selector: 'app-create-task-sheet',
  templateUrl: 'create-task-sheet.component.html',
  styleUrls: ['create-task-sheet.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonList, ReactiveFormsModule, IonIcon, IonSpinner, IonContent],
})
export class CreateTaskSheetComponent implements OnInit {
  private modalCtrl = inject(ModalController);
  protected store = inject(TasksStore);
  protected tasksService = inject(TasksService);

  form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
    due_date: new FormControl<string | null>(null),
    priority: new FormControl<'high' | 'medium' | 'low'>('medium', { nonNullable: true }),
    tag: new FormControl('', { nonNullable: true }),
    subtasks: new FormArray<FormControl<string>>([]),
  });

  constructor() {
    addIcons({ calendarOutline, repeatOutline, listOutline, addOutline });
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
      });
      for (const sub of t.subtasks ?? []) {
        this.subtasks.push(new FormControl(sub.title, { nonNullable: true }));
      }
    }
  }

  get subtasks(): FormArray<FormControl<string>> {
    return this.form.get('subtasks') as FormArray<FormControl<string>>;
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
    this.subtasks.push(new FormControl('', { nonNullable: true }));
  }

  async save(): Promise<void> {
    if (this.form.invalid) return;

    const { subtasks, ...dto } = this.form.getRawValue();
    const editing = this.store.editingTask();

    if (editing) {
      await this.store.updateTask(editing.id, dto);
      this.store.setEditingTask(null);
      await this.modalCtrl.dismiss(null, 'confirm');
      return;
    }

    const task = await this.store.createTask(dto);
    const nonBlankSubtasks = subtasks.filter((s) => s?.trim().length > 0);
    for (const title of nonBlankSubtasks) {
      await this.tasksService.createTask({ title: title.trim(), parent_id: task.id });
    }
    await this.modalCtrl.dismiss(task, 'confirm');
  }
}
