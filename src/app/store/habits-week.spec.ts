import { TestBed } from '@angular/core/testing';
import { HabitsService } from '../core/services/habits/habits.service';
import { toLocalDateString } from '../shared/utils/time.util';
import { HabitsStore } from './habits.store';

describe('HabitsStore week', () => {
  const today = toLocalDateString(new Date());
  let svc: jasmine.SpyObj<HabitsService>;
  let store: InstanceType<typeof HabitsStore>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj('HabitsService', ['getWeek', 'toggleCompletion', 'updateHabit']);
    svc.getWeek.and.resolveTo([{ id: 'h1', completedDates: ['2020-01-01'] }] as never);
    svc.toggleCompletion.and.resolveTo();
    TestBed.configureTestingModule({ providers: [{ provide: HabitsService, useValue: svc }] });
    store = TestBed.inject(HabitsStore);
    await store.loadWeek();
  });

  it('marks and unmarks today without touching other days', async () => {
    await store.toggleToday('h1');
    expect(store.week()[0].completedDates).toEqual(['2020-01-01', today]);
    await store.toggleToday('h1');
    expect(store.week()[0].completedDates).toEqual(['2020-01-01']);
  });

  it('undoes the mark when saving fails', async () => {
    svc.toggleCompletion.and.rejectWith(new Error('offline'));
    await store.toggleToday('h1');
    expect(store.week()[0].completedDates).toEqual(['2020-01-01']);
  });

  it('reports a failed load and keeps what was already there', async () => {
    svc.getWeek.and.rejectWith(new Error('offline'));
    await store.loadWeek();
    expect(store.weekError()).toContain('offline');
    expect(store.week().length).toBe(1);
  });

  it('undoes a failed edit and lets the caller know', async () => {
    svc.updateHabit.and.rejectWith(new Error('offline'));
    const before = store.week();
    await expectAsync(store.updateHabit('h1', { title: 'New', color: 'health' })).toBeRejectedWithError('offline');
    expect(store.week()).toEqual(before);
  });
});
