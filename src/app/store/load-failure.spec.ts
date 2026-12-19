import { TestBed } from '@angular/core/testing';
import { HabitsService } from '../core/services/habits/habits.service';
import { TasksService } from '../core/services/tasks/tasks.service';
import { HabitsStore } from './habits.store';
import { TasksStore } from './tasks.store';

describe('day load failures', () => {
  const monday = new Date(2026, 11, 14);
  const tuesday = new Date(2026, 11, 15);

  it('tasks: drops the previous day on failure, keeps the list when the same day fails', async () => {
    const svc = jasmine.createSpyObj('TasksService', ['getTasksForDate']);
    TestBed.configureTestingModule({ providers: [{ provide: TasksService, useValue: svc }] });
    const store = TestBed.inject(TasksStore);

    svc.getTasksForDate.and.resolveTo([{ id: 't1' }]);
    await store.loadTasksForDate(monday);
    svc.getTasksForDate.and.rejectWith(new Error('offline'));

    await store.loadTasksForDate(monday);
    expect(store.todayTasks().length).toBe(1);
    expect(store.error()).toContain('offline');

    await store.loadTasksForDate(tuesday);
    expect(store.todayTasks()).toEqual([]);
    expect(store.error()).toContain('offline');
  });

  it('habits: drops the previous day on failure, keeps the list when the same day fails', async () => {
    const svc = jasmine.createSpyObj('HabitsService', ['getHabitsForDate']);
    TestBed.configureTestingModule({ providers: [{ provide: HabitsService, useValue: svc }] });
    const store = TestBed.inject(HabitsStore);

    svc.getHabitsForDate.and.resolveTo([{ id: 'h1' }]);
    await store.loadHabitsForDate(monday);
    svc.getHabitsForDate.and.rejectWith(new Error('offline'));

    await store.loadHabitsForDate(monday);
    expect(store.todayHabits().length).toBe(1);
    expect(store.error()).toContain('offline');

    await store.loadHabitsForDate(tuesday);
    expect(store.todayHabits()).toEqual([]);
    expect(store.error()).toContain('offline');
  });

  it('tasks: ignores a slow answer for a day the user already left', async () => {
    const svc = jasmine.createSpyObj('TasksService', ['getTasksForDate']);
    TestBed.configureTestingModule({ providers: [{ provide: TasksService, useValue: svc }] });
    const store = TestBed.inject(TasksStore);

    let answerMonday!: (tasks: unknown[]) => void;
    svc.getTasksForDate.and.returnValues(
      new Promise((resolve) => (answerMonday = resolve)),
      Promise.resolve([{ id: 'tuesday' }]),
    );
    const slow = store.loadTasksForDate(monday);
    await store.loadTasksForDate(tuesday);
    answerMonday([{ id: 'monday' }]);
    await slow;

    expect(store.todayTasks().map((t) => t.id)).toEqual(['tuesday']);
  });
});
