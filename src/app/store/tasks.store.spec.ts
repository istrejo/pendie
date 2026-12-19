import { TestBed } from '@angular/core/testing';
import { TasksStore } from './tasks.store';
import { Task, TasksService } from '../core/services/tasks/tasks.service';

describe('TasksStore completeTask', () => {
  let service: jasmine.SpyObj<TasksService>;
  let store: InstanceType<typeof TasksStore>;

  beforeEach(() => {
    service = jasmine.createSpyObj<TasksService>('TasksService', ['getTasksForDate', 'toggleCompletion']);
    service.toggleCompletion.and.resolveTo();
    TestBed.configureTestingModule({ providers: [{ provide: TasksService, useValue: service }] });
    store = TestBed.inject(TasksStore);
  });

  it('saves a task that is not in the loaded day, with its subtasks', async () => {
    await store.completeTask('t', ['s1', 's2']);
    expect(service.toggleCompletion.calls.allArgs()).toEqual([['t', false], ['s1', false], ['s2', false]]);
  });

  it('never reopens a task or subtask that is already done', async () => {
    service.getTasksForDate.and.resolveTo([
      { id: 't', title: 'Write', is_completed: true, subtasks: [{ id: 's1', is_completed: true }, { id: 's2', is_completed: false }] },
    ] as unknown as Task[]);
    await store.loadTasksForDate(new Date());
    await store.completeTask('t', ['s1', 's2']);
    expect(service.toggleCompletion.calls.allArgs()).toEqual([['s2', false]]);
    expect(store.todayTasks()[0].is_completed).toBeTrue();
  });
});
