import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ModalController, ToastController } from '@ionic/angular';
import { CreateTaskSheetComponent } from './create-task-sheet.component';
import { CalendarStore } from '../../../../store/calendar.store';
import { HabitsStore } from '../../../../store/habits.store';
import { DeleteTaskService } from '../../services/delete-task.service';
import { TasksStore } from '../../../../store/tasks.store';
import { CreateTaskService } from '../../services/create-task.service';
import { Tables } from '../../../../shared/types/database.types';
import { toLocalDateString } from '../../../../shared/utils/time.util';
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
  let deleteSpy: jasmine.SpyObj<DeleteTaskService>;
  let editingTask: Task | null = null;

  beforeEach(async () => {
    storeSpy = jasmine.createSpyObj('TasksStore', ['editingTask']);
    Object.assign(storeSpy, { editingTask: () => editingTask, todayTasks: () => [], selectedDate: () => new Date() });
    editingTask = null;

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

    deleteSpy = jasmine.createSpyObj('DeleteTaskService', ['confirmAndDelete']);

    await TestBed.configureTestingModule({
      imports: [CreateTaskSheetComponent],
      providers: [
        { provide: TasksStore, useValue: storeSpy },
        { provide: ModalController, useValue: modalSpy },
        { provide: ToastController, useValue: {} },
        { provide: HabitsStore, useValue: { todayHabits: () => [] } },
        { provide: CalendarStore, useValue: { events: () => [] } },
        { provide: DeleteTaskService, useValue: deleteSpy },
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

  function reopen(setup: () => void): void {
    fixture = TestBed.createComponent(CreateTaskSheetComponent);
    component = fixture.componentInstance;
    setup();
    fixture.detectChanges();
  }

  it('starts with the date and time of the gap that opened it', () => {
    reopen(() => {
      component.prefillDate = '2026-12-21';
      component.prefillTime = '12:25';
    });
    expect(component.form.value.due_date).toBe('2026-12-21');
    expect(component.form.value.scheduled_time).toBe('12:25');
  });

  it('loads the stored time and length when editing', () => {
    editingTask = { ...mockTask, scheduled_time: '12:25:00', duration_minutes: 60 };
    reopen(() => undefined);
    expect(component.form.value.scheduled_time).toBe('12:25');
    expect(component.form.value.duration_minutes).toBe(60);
    expect(component.form.dirty).toBeFalse();
  });

  it('opens a dated task whose date comes from the database with a time and offset', () => {
    const due = toLocalDateString(new Date());
    editingTask = { ...mockTask, due_date: `${due}T00:00:00+00:00` };
    fixture = TestBed.createComponent(CreateTaskSheetComponent);
    component = fixture.componentInstance;

    expect(() => fixture.detectChanges()).not.toThrow();
    expect(component.form.controls.due_date.value).toBe(due);
  });

  it('keeps the sheet open and says so when saving fails', fakeAsync(() => {
    createTaskSvcSpy.save.and.returnValue(Promise.reject(new Error('column does not exist')));
    component.form.controls.title.setValue('Buy milk');
    component.save();
    tick();
    fixture.detectChanges();
    expect(modalSpy.dismiss).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role=alert]')).not.toBeNull();
  }));

  it('does not save a deleted task when the sheet closes', fakeAsync(() => {
    editingTask = mockTask;
    reopen(() => undefined);
    component.form.markAsDirty();
    deleteSpy.confirmAndDelete.and.resolveTo(true);
    component.deleteTask();
    tick();
    component.ionViewWillLeave();
    tick();
    expect(modalSpy.dismiss).toHaveBeenCalled();
    expect(createTaskSvcSpy.save).not.toHaveBeenCalled();
  }));

  it('keeps the task when the delete is cancelled', fakeAsync(() => {
    editingTask = mockTask;
    deleteSpy.confirmAndDelete.and.resolveTo(false);
    component.deleteTask();
    tick();
    expect(modalSpy.dismiss).not.toHaveBeenCalled();
  }));
});
