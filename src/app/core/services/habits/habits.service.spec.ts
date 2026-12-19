import { TestBed } from '@angular/core/testing';
import { HabitsService } from './habits.service';
import { supabase } from '../../api/supabase.client';
import { AuthStore } from '../../../store/auth.store';
import { Tables } from '../../../shared/types/database.types';

type Habit = Tables<'habits'>;

function queryBuilder(result: { data: any; error: any }) {
  const b: any = {
    select: () => b,
    insert: () => b,
    update: () => b,
    delete: () => b,
    eq: () => b,
    order: () => b,
    gte: () => b,
    lte: () => b,
    single: () => Promise.resolve(result),
    maybeSingle: () => Promise.resolve(result),
    then: (resolve: any, reject?: any) => Promise.resolve(result).then(resolve, reject),
    catch: (onRejected: any) => Promise.resolve(result).catch(onRejected),
  };
  return b;
}

const MOCK_HABIT: Habit = {
  id: 'habit-1',
  title: 'Exercise',
  color: '#00ff00',
  frequency: 'daily',
  recurrence_days: 127,
  is_active: true,
  user_id: 'user-1',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  current_streak: 0,
  description: null,
  scheduled_time: null,
  category_id: null,
  position: null,
};

describe('HabitsService', () => {
  let service: HabitsService;
  let fromSpy: jasmine.Spy;
  let mockUserId: string | null;

  beforeEach(() => {
    mockUserId = 'user-1';
    TestBed.configureTestingModule({
      providers: [
        HabitsService,
        { provide: AuthStore, useValue: { userId: () => mockUserId } },
      ],
    });
    service = TestBed.inject(HabitsService);
    fromSpy = spyOn(supabase, 'from');
  });

  // --- getHabitsForDate ---

  it('returns habits with completion status for the given date', async () => {
    fromSpy.and.callFake((table: string) => {
      if (table === 'habits') return queryBuilder({ data: [MOCK_HABIT], error: null });
      if (table === 'habit_logs') return queryBuilder({ data: [{ id: 'log-1', habit_id: 'habit-1' }], error: null });
      return queryBuilder({ data: null, error: null });
    });

    const result = await service.getHabitsForDate(new Date(2026, 5, 14));

    expect(result.length).toBe(1);
    expect(result[0].completed).toBeTrue();
    expect(result[0].logId).toBe('log-1');
  });

  it('marks habit as not completed when no log exists', async () => {
    fromSpy.and.callFake((table: string) => {
      if (table === 'habits') return queryBuilder({ data: [MOCK_HABIT], error: null });
      if (table === 'habit_logs') return queryBuilder({ data: [], error: null });
      return queryBuilder({ data: null, error: null });
    });

    const result = await service.getHabitsForDate(new Date(2026, 5, 14));

    expect(result[0].completed).toBeFalse();
    expect(result[0].logId).toBeNull();
  });

  it('returns empty array when no active habits exist', async () => {
    fromSpy.and.callFake((table: string) => {
      if (table === 'habits') return queryBuilder({ data: [], error: null });
      if (table === 'habit_logs') return queryBuilder({ data: [], error: null });
      return queryBuilder({ data: null, error: null });
    });

    const result = await service.getHabitsForDate(new Date(2026, 5, 14));
    expect(result).toEqual([]);
  });

  it('throws when the habits query returns a Supabase error', async () => {
    fromSpy.and.callFake((table: string) => {
      if (table === 'habits') return queryBuilder({ data: null, error: new Error('habits error') });
      return queryBuilder({ data: [], error: null });
    });

    await expectAsync(service.getHabitsForDate(new Date(2026, 5, 14))).toBeRejectedWithError('habits error');
  });

  it('throws when the habit_logs query returns a Supabase error', async () => {
    fromSpy.and.callFake((table: string) => {
      if (table === 'habits') return queryBuilder({ data: [MOCK_HABIT], error: null });
      if (table === 'habit_logs') return queryBuilder({ data: null, error: new Error('logs error') });
      return queryBuilder({ data: null, error: null });
    });

    await expectAsync(service.getHabitsForDate(new Date(2026, 5, 14))).toBeRejectedWithError('logs error');
  });

  // --- toggleCompletion: delete existing log ---

  it('deletes the existing log when the habit is already completed', async () => {
    fromSpy.and.returnValues(
      queryBuilder({ data: { id: 'log-1' }, error: null }), // maybeSingle: existing log found
      queryBuilder({ data: null, error: null }),             // delete
    );

    await expectAsync(service.toggleCompletion('habit-1', new Date(2026, 5, 14))).toBeResolved();
    expect(fromSpy).toHaveBeenCalledWith('habit_logs');
  });

  it('throws when deleting an existing log fails', async () => {
    fromSpy.and.returnValues(
      queryBuilder({ data: { id: 'log-1' }, error: null }),
      queryBuilder({ data: null, error: new Error('delete failed') }),
    );

    await expectAsync(service.toggleCompletion('habit-1', new Date(2026, 5, 14))).toBeRejectedWithError('delete failed');
  });

  // --- toggleCompletion: insert new log ---

  it('inserts a new log when no existing log is found', async () => {
    fromSpy.and.returnValues(
      queryBuilder({ data: null, error: null }), // maybeSingle: no existing log
      queryBuilder({ data: null, error: null }), // insert
    );

    await expectAsync(service.toggleCompletion('habit-1', new Date(2026, 5, 14))).toBeResolved();
  });

  it('throws when inserting a new log fails', async () => {
    fromSpy.and.returnValues(
      queryBuilder({ data: null, error: null }),
      queryBuilder({ data: null, error: new Error('insert failed') }),
    );

    await expectAsync(service.toggleCompletion('habit-1', new Date(2026, 5, 14))).toBeRejectedWithError('insert failed');
  });

  it('throws "Not authenticated" when userId is null during toggleCompletion', async () => {
    mockUserId = null;
    fromSpy.and.returnValue(queryBuilder({ data: null, error: null }));

    await expectAsync(service.toggleCompletion('habit-1', new Date(2026, 5, 14))).toBeRejectedWithError('Not authenticated');
  });

  // --- createHabit ---

  it('returns the created habit', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: MOCK_HABIT, error: null }));

    const result = await service.createHabit({
      title: 'Exercise',
      color: '#00ff00',
      recurrence_days: 127,
      description: null,
      scheduled_time: null,
      category_id: null,
    });

    expect(result).toEqual(MOCK_HABIT);
  });

  it('throws when createHabit returns a Supabase error', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: new Error('insert failed') }));

    await expectAsync(
      service.createHabit({ title: 'X', color: '#fff', recurrence_days: 127, description: null, scheduled_time: null, category_id: null })
    ).toBeRejectedWithError('insert failed');
  });

  // --- updateHabit ---

  it('returns the updated habit', async () => {
    const updated = { ...MOCK_HABIT, title: 'Run' };
    fromSpy.and.returnValue(queryBuilder({ data: updated, error: null }));

    const result = await service.updateHabit('habit-1', { title: 'Run' });
    expect(result).toEqual(updated);
  });

  it('throws when updateHabit returns a Supabase error', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: new Error('update failed') }));

    await expectAsync(service.updateHabit('habit-1', { title: 'X' })).toBeRejectedWithError('update failed');
  });

  // --- deactivateHabit ---

  it('resolves without throwing on successful deactivation', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: null }));

    await expectAsync(service.deactivateHabit('habit-1')).toBeResolved();
  });

  it('throws when deactivateHabit returns a Supabase error', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: new Error('update failed') }));

    await expectAsync(service.deactivateHabit('habit-1')).toBeRejectedWithError('update failed');
  });

  it('getWeek groups completions by habit and keeps habits with none', async () => {
    const other = { ...MOCK_HABIT, id: 'habit-2' };
    fromSpy.and.callFake((table: string) =>
      table === 'habits'
        ? queryBuilder({ data: [MOCK_HABIT, other], error: null })
        : queryBuilder({ data: [{ habit_id: 'habit-1', completed_date: '2026-12-14' }], error: null }),
    );

    const week = await service.getWeek(new Date(2026, 11, 14), new Date(2026, 11, 20));

    expect(week.map((h) => [h.id, h.completedDates])).toEqual([['habit-1', ['2026-12-14']], ['habit-2', []]]);
  });

  it('getWeek rejects instead of showing an empty week when a query fails', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: new Error('offline') }));
    await expectAsync(service.getWeek(new Date(), new Date())).toBeRejectedWithError('offline');
  });
});
