import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { CreateTaskService, TaskFormValue } from './create-task.service';
import { TasksStore } from '../../../store/tasks.store';
import { TasksService } from '../../../core/services/tasks/tasks.service';
import { Tables } from '../../../shared/types/database.types';
import { provideTranslateTesting } from '../../../shared/testing/provide-translate-testing';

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

const baseFormValue: TaskFormValue = {
  title: 'Buy milk',
  description: '',
  due_date: '2026-06-12',
  frequency: null,
  recurrence_days: null,
  priority: 'medium',
  tag: '',
  is_completed: false,
  subtasks: [],
};

describe('CreateTaskService', () => {
  let service: CreateTaskService;
  let storeSpy: jasmine.SpyObj<{ createTask: jasmine.Spy; updateTask: jasmine.Spy; setEditingTask: jasmine.Spy }>;
  let tasksSvcSpy: jasmine.SpyObj<TasksService>;

  beforeEach(() => {
    storeSpy = jasmine.createSpyObj('TasksStore', ['createTask', 'updateTask', 'setEditingTask']);
    storeSpy.createTask.and.returnValue(Promise.resolve(mockTask));
    storeSpy.updateTask.and.returnValue(Promise.resolve());
    storeSpy.setEditingTask.and.stub();

    tasksSvcSpy = jasmine.createSpyObj('TasksService', ['createTask', 'deleteTask', 'updateTask']);
    tasksSvcSpy.createTask.and.returnValue(Promise.resolve({ ...mockTask, id: 'subtask-1' }));
    tasksSvcSpy.deleteTask.and.returnValue(Promise.resolve());
    tasksSvcSpy.updateTask.and.returnValue(Promise.resolve({ ...mockTask, is_completed: true }));

    TestBed.configureTestingModule({
      providers: [
        CreateTaskService,
        { provide: TasksStore, useValue: storeSpy },
        { provide: TasksService, useValue: tasksSvcSpy },
        provideTranslateTesting(),
      ],
    });

    service = TestBed.inject(CreateTaskService);
  });

  // --- getFrequencyLabel ---

  it('returns Frequency when no selection', () => {
    expect(service.getFrequencyLabel(null, null)).toBe('Frequency');
  });

  it('returns Every day when frequency is daily with no recurrence_days', () => {
    expect(service.getFrequencyLabel('daily', null)).toBe('Every day');
  });

  it('returns Every day when all 7 days selected (bitmask 127)', () => {
    expect(service.getFrequencyLabel('daily', 127)).toBe('Every day');
  });

  it('returns Mon – Fri when weekdays selected (bitmask 62)', () => {
    expect(service.getFrequencyLabel('daily', 62)).toBe('Mon – Fri');
  });

  it('returns Custom for any other bitmask', () => {
    expect(service.getFrequencyLabel('daily', 4)).toBe('Custom');
  });

  // --- toggleDay ---

  it('activates a bit when current is null', () => {
    expect(service.toggleDay(null, 1)).toBe(126); // 127 XOR 1
  });

  it('deactivates a bit that is set', () => {
    expect(service.toggleDay(1, 1)).toBe(0);
  });

  it('flips only the target bit', () => {
    expect(service.toggleDay(3, 1)).toBe(2);
  });

  // --- isDaySelected ---

  it('returns false when bitmask is null', () => {
    expect(service.isDaySelected(null, 1)).toBeFalse();
  });

  it('returns true when bit is set', () => {
    expect(service.isDaySelected(1, 1)).toBeTrue();
  });

  it('returns false when bit is not set', () => {
    expect(service.isDaySelected(3, 4)).toBeFalse();
  });

  // --- buildTaskDto ---

  it('maps form fields to CreateTaskDto', () => {
    const dto = service.buildTaskDto({
      title: 'Buy milk',
      description: 'From the store',
      due_date: '2026-06-12',
      frequency: null,
      recurrence_days: null,
      priority: 'high',
      tag: 'shopping',
      is_completed: false,
    });
    expect(dto).toEqual(jasmine.objectContaining({
      title: 'Buy milk',
      description: 'From the store',
      priority: 'high',
      tag: 'shopping',
    }));
  });

  it('does not include subtasks in dto', () => {
    const dto = service.buildTaskDto({ ...baseFormValue }) as Record<string, unknown>;
    expect(dto['subtasks']).toBeUndefined();
  });

  it('leaves time and duration out when the task has none, so saving works before the migration', () => {
    const dto = service.buildTaskDto({ ...baseFormValue, scheduled_time: null, duration_minutes: null });
    expect('scheduled_time' in dto).toBeFalse();
    expect('duration_minutes' in dto).toBeFalse();
  });

  it('includes time and duration when set', () => {
    const dto = service.buildTaskDto({ ...baseFormValue, scheduled_time: '12:25', duration_minutes: 60 });
    expect(dto.scheduled_time).toBe('12:25');
    expect(dto.duration_minutes).toBe(60);
  });

  it('clears time and duration when editing a task that had them', () => {
    const dto = service.buildTaskDto(
      { ...baseFormValue, scheduled_time: null, duration_minutes: null },
      { ...mockTask, scheduled_time: '12:25:00', duration_minutes: 60 },
    );
    expect(dto.scheduled_time).toBeNull();
    expect(dto.duration_minutes).toBeNull();
  });

  // --- save() — create path ---

  it('calls store.createTask with correct dto', fakeAsync(() => {
    service.save(baseFormValue, null);
    tick();
    expect(storeSpy.createTask).toHaveBeenCalledWith(
      jasmine.objectContaining({ title: 'Buy milk' })
    );
  }));

  it('returns the created task', fakeAsync(async () => {
    const result = await service.save(baseFormValue, null);
    tick();
    expect(result.id).toBe('task-1');
  }));

  it('creates subtasks with parent_id after parent is created', fakeAsync(() => {
    const formValue: TaskFormValue = {
      ...baseFormValue,
      subtasks: [{ id: null, title: 'Subtask one', is_completed: false }],
    };
    service.save(formValue, null);
    tick();
    expect(tasksSvcSpy.createTask).toHaveBeenCalledWith(
      jasmine.objectContaining({ title: 'Subtask one', parent_id: 'task-1' })
    );
  }));

  it('skips blank subtask entries on create', fakeAsync(() => {
    const formValue: TaskFormValue = {
      ...baseFormValue,
      subtasks: [{ id: null, title: '', is_completed: false }],
    };
    service.save(formValue, null);
    tick();
    expect(tasksSvcSpy.createTask).not.toHaveBeenCalled();
  }));

  // --- save() — edit path ---

  it('calls store.updateTask with editing id on edit', fakeAsync(() => {
    service.save(baseFormValue, mockTask);
    tick();
    expect(storeSpy.updateTask).toHaveBeenCalledWith(
      'task-1',
      jasmine.objectContaining({ title: 'Buy milk' })
    );
  }));

  it('only creates subtasks with id null on edit', fakeAsync(() => {
    const formValue: TaskFormValue = {
      ...baseFormValue,
      subtasks: [
        { id: 'existing-sub', title: 'Old subtask', is_completed: false },
        { id: null, title: 'New subtask', is_completed: false },
      ],
    };
    service.save(formValue, mockTask);
    tick();
    expect(tasksSvcSpy.createTask).toHaveBeenCalledTimes(1);
    expect(tasksSvcSpy.createTask).toHaveBeenCalledWith(
      jasmine.objectContaining({ title: 'New subtask', parent_id: 'task-1' })
    );
  }));

  it('calls store.setEditingTask(null) after edit', fakeAsync(() => {
    service.save(baseFormValue, mockTask);
    tick();
    expect(storeSpy.setEditingTask).toHaveBeenCalledWith(null);
  }));

  // --- deleteSubtask ---

  it('delegates to tasksService.deleteTask', fakeAsync(() => {
    service.deleteSubtask('sub-123');
    tick();
    expect(tasksSvcSpy.deleteTask).toHaveBeenCalledWith('sub-123');
  }));

  // --- toggleSubtaskCompletion ---

  it('delegates to tasksService.updateTask with is_completed', fakeAsync(() => {
    service.toggleSubtaskCompletion('sub-123', true);
    tick();
    expect(tasksSvcSpy.updateTask).toHaveBeenCalledWith('sub-123', { is_completed: true });
  }));
});
