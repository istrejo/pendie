import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ModalController } from '@ionic/angular';
import { CreateTaskSheetComponent } from './create-task-sheet.component';
import { TasksStore } from '../../../../store/tasks.store';
import { TasksService } from '../../../../core/services/tasks/tasks.service';
import { Tables } from '../../../../shared/types/database.types';

type Task = Tables<'tasks'>;

const mockTask: Task = {
  id: 'task-1',
  title: 'Buy milk',
  description: null,
  due_date: null,
  frequency: null,
  recurrence_days: null,
  priority: 'medium',
  tag: null,
  category_id: null,
  is_completed: false,
  completed_at: null,
  parent_id: null,
  position: null,
  user_id: 'user-1',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe('CreateTaskSheetComponent', () => {
  let component: CreateTaskSheetComponent;
  let fixture: ComponentFixture<CreateTaskSheetComponent>;
  let storeSpy: jasmine.SpyObj<{ createTask: jasmine.Spy }>;
  let serviceSpy: jasmine.SpyObj<TasksService>;
  let modalSpy: jasmine.SpyObj<ModalController>;

  beforeEach(async () => {
    storeSpy = jasmine.createSpyObj('TasksStore', ['createTask']);
    storeSpy.createTask.and.returnValue(Promise.resolve(mockTask));

    serviceSpy = jasmine.createSpyObj('TasksService', ['createTask']);
    serviceSpy.createTask.and.returnValue(Promise.resolve({ ...mockTask, id: 'subtask-1' }));

    modalSpy = jasmine.createSpyObj('ModalController', ['dismiss']);
    modalSpy.dismiss.and.returnValue(Promise.resolve(true));

    await TestBed.configureTestingModule({
      imports: [CreateTaskSheetComponent],
      providers: [
        { provide: TasksStore, useValue: storeSpy },
        { provide: TasksService, useValue: serviceSpy },
        { provide: ModalController, useValue: modalSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateTaskSheetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // 1. Form initializes with empty title and priority 'medium'
  it('initializes with empty title and priority medium', () => {
    expect(component.form.value.title).toBe('');
    expect(component.form.value.priority).toBe('medium');
  });

  // 2. Save button disabled when title is empty
  it('disables save button when title is empty', () => {
    fixture.detectChanges();
    const saveBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.save-btn');
    expect(saveBtn.disabled).toBeTrue();
  });

  // 3. Save button enabled when title has value
  it('enables save button when title has value', () => {
    component.form.controls.title.setValue('Buy milk');
    fixture.detectChanges();
    const saveBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.save-btn');
    expect(saveBtn.disabled).toBeFalse();
  });

  // 4. due_date defaults to today on new task
  it('defaults due_date to today for new tasks', () => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    const todayStr = `${y}-${m}-${d}`;
    expect(component.form.controls.due_date.value).toBe(todayStr);
  });

  // 5. "Today" chip toggles due_date: click once clears, click again restores
  it('clears due_date on first click and restores on second click', () => {
    component.setDueDate();
    expect(component.form.controls.due_date.value).toBeNull();
    component.setDueDate();
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    expect(component.form.controls.due_date.value).toBe(`${y}-${m}-${d}`);
  });

  // 6. "Add subtask" appends new control to subtasks FormArray
  it('appends a new control to subtasks FormArray when Add subtask is clicked', () => {
    expect(component.subtasks.length).toBe(0);
    component.addSubtask();
    expect(component.subtasks.length).toBe(1);
  });

  // 7. save() is no-op when title empty
  it('does not call store.createTask when title is empty', fakeAsync(() => {
    component.form.controls.title.setValue('');
    component.save();
    tick();
    expect(storeSpy.createTask).not.toHaveBeenCalled();
  }));

  // 8. save() calls store.createTask with correct DTO
  it('calls store.createTask with correct DTO', fakeAsync(() => {
    component.form.controls.title.setValue('Buy milk');
    component.form.controls.description.setValue('From the store');
    component.form.controls.due_date.setValue('2026-06-11');
    component.form.controls.priority.setValue('high');
    component.form.controls.tag.setValue('shopping');
    component.save();
    tick();
    expect(storeSpy.createTask).toHaveBeenCalledWith(
      jasmine.objectContaining({
        title: 'Buy milk',
        description: 'From the store',
        due_date: '2026-06-11',
        priority: 'high',
        tag: 'shopping',
      })
    );
  }));

  // 9. save() calls modal.dismiss(task, 'confirm') on success
  it('calls modal.dismiss with task and confirm role on success', fakeAsync(() => {
    component.form.controls.title.setValue('Buy milk');
    component.save();
    tick();
    expect(modalSpy.dismiss).toHaveBeenCalledWith(mockTask, 'confirm');
  }));

  // 10. save() creates subtask rows with parent_id after parent
  it('creates subtask rows with parent_id for non-blank subtasks', fakeAsync(() => {
    component.form.controls.title.setValue('Buy milk');
    component.addSubtask();
    component.subtasks.controls[0].setValue({ id: null, title: 'Subtask one', is_completed: false });
    component.save();
    tick();
    expect(serviceSpy.createTask).toHaveBeenCalledWith(
      jasmine.objectContaining({ title: 'Subtask one', parent_id: 'task-1' })
    );
  }));

  // 11. save() skips blank subtask entries
  it('skips blank subtask entries when saving', fakeAsync(() => {
    component.form.controls.title.setValue('Buy milk');
    component.addSubtask();
    component.subtasks.controls[0].setValue({ id: null, title: '', is_completed: false });
    component.save();
    tick();
    expect(serviceSpy.createTask).not.toHaveBeenCalled();
  }));
});
