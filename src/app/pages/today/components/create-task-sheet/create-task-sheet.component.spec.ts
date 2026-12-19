import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ModalController } from '@ionic/angular';
import { CreateTaskSheetComponent } from './create-task-sheet.component';
import { TasksStore } from '../../../../store/tasks.store';
import { CreateTaskService } from '../../services/create-task.service';
import { Tables } from '../../../../shared/types/database.types';
import { provideTranslateTesting } from '../../../../shared/testing/provide-translate-testing';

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
  scheduled_time: null,
  duration_minutes: null,
  position: null,
  user_id: 'user-1',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe('CreateTaskSheetComponent', () => {
  let component: CreateTaskSheetComponent;
  let fixture: ComponentFixture<CreateTaskSheetComponent>;
  let storeSpy: jasmine.SpyObj<{ editingTask: jasmine.Spy }>;
  let createTaskSvcSpy: jasmine.SpyObj<CreateTaskService>;
  let modalSpy: jasmine.SpyObj<ModalController>;

  beforeEach(async () => {
    storeSpy = jasmine.createSpyObj('TasksStore', ['editingTask']);
    (storeSpy as unknown as { editingTask: () => Task | null }).editingTask = () => null;

    createTaskSvcSpy = jasmine.createSpyObj('CreateTaskService', [
      'save',
      'deleteSubtask',
      'toggleSubtaskCompletion',
      'getFrequencyLabel',
      'toggleDay',
      'isDaySelected',
    ]);
    createTaskSvcSpy.save.and.returnValue(Promise.resolve(mockTask));
    createTaskSvcSpy.getFrequencyLabel.and.returnValue('Frequency');
    createTaskSvcSpy.toggleDay.and.returnValue(0);
    createTaskSvcSpy.isDaySelected.and.returnValue(false);

    modalSpy = jasmine.createSpyObj('ModalController', ['dismiss']);
    modalSpy.dismiss.and.returnValue(Promise.resolve(true));

    await TestBed.configureTestingModule({
      imports: [CreateTaskSheetComponent],
      providers: [
        { provide: TasksStore, useValue: storeSpy },
        { provide: ModalController, useValue: modalSpy },
        provideTranslateTesting(),
      ],
    })
    .overrideComponent(CreateTaskSheetComponent, {
      set: { providers: [{ provide: CreateTaskService, useValue: createTaskSvcSpy }] },
    })
    .compileComponents();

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
  it('does not call createTaskService.save when title is empty', fakeAsync(() => {
    component.form.controls.title.setValue('');
    component.save();
    tick();
    expect(createTaskSvcSpy.save).not.toHaveBeenCalled();
  }));

  // 8. save() calls createTaskService.save with form value
  it('calls createTaskService.save with form raw value', fakeAsync(() => {
    component.form.controls.title.setValue('Buy milk');
    component.form.controls.description.setValue('From the store');
    component.form.controls.due_date.setValue('2026-06-11');
    component.form.controls.priority.setValue('high');
    component.form.controls.tag.setValue('shopping');
    component.save();
    tick();
    expect(createTaskSvcSpy.save).toHaveBeenCalledWith(
      jasmine.objectContaining({
        title: 'Buy milk',
        description: 'From the store',
        due_date: '2026-06-11',
        priority: 'high',
        tag: 'shopping',
      }),
      null
    );
  }));

  // 9. save() calls modal.dismiss(task, 'confirm') on success
  it('calls modal.dismiss with task and confirm role on success', fakeAsync(() => {
    component.form.controls.title.setValue('Buy milk');
    component.save();
    tick();
    expect(modalSpy.dismiss).toHaveBeenCalledWith(mockTask, 'confirm');
  }));

  // 10. addSubtask + save passes subtasks in form value
  it('includes subtask in form value passed to service', fakeAsync(() => {
    component.form.controls.title.setValue('Buy milk');
    component.addSubtask();
    component.subtasks.controls[0].setValue({ id: null, title: 'Subtask one', is_completed: false });
    component.save();
    tick();
    expect(createTaskSvcSpy.save).toHaveBeenCalledWith(
      jasmine.objectContaining({
        subtasks: jasmine.arrayContaining([
          jasmine.objectContaining({ title: 'Subtask one' }),
        ]),
      }),
      null
    );
  }));
});
