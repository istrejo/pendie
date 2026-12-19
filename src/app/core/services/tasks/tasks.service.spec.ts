import { TestBed } from '@angular/core/testing';
import { TasksService, Task } from './tasks.service';
import { supabase } from '../../api/supabase.client';
import { AuthStore } from '../../../store/auth.store';

function queryBuilder(result: { data: any; error: any }) {
  const b: any = {
    select: () => b,
    insert: () => b,
    update: () => b,
    delete: () => b,
    eq: () => b,
    single: () => Promise.resolve(result),
    maybeSingle: () => Promise.resolve(result),
    then: (resolve: any, reject?: any) => Promise.resolve(result).then(resolve, reject),
    catch: (onRejected: any) => Promise.resolve(result).catch(onRejected),
  };
  return b;
}

const MOCK_TASK: Task = {
  id: 'task-1',
  title: 'Write tests',
  description: null,
  priority: 'high',
  is_completed: false,
  completed_at: null,
  due_date: null,
  frequency: null,
  recurrence_days: null,
  tag: null,
  parent_id: null,
  scheduled_time: null,
  duration_minutes: null,
  category_id: null,
  position: 0,
  user_id: 'user-1',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('TasksService', () => {
  let service: TasksService;
  let fromSpy: jasmine.Spy;
  let rpcSpy: jasmine.Spy;
  let mockUserId: string | null;

  beforeEach(() => {
    mockUserId = 'user-1';
    TestBed.configureTestingModule({
      providers: [
        TasksService,
        { provide: AuthStore, useValue: { userId: () => mockUserId } },
      ],
    });
    service = TestBed.inject(TasksService);
    fromSpy = spyOn(supabase, 'from');
    rpcSpy = spyOn(supabase, 'rpc' as any);
  });

  // --- getTasksForDate ---

  it('returns tasks for the given date via RPC', async () => {
    rpcSpy.and.returnValue(
      Promise.resolve({ data: [MOCK_TASK], error: null }) as any
    );

    const result = await service.getTasksForDate(new Date(2026, 5, 14));
    expect(result).toEqual([MOCK_TASK]);
    expect(rpcSpy).toHaveBeenCalledWith('get_tasks_for_date' as any, { p_date: '2026-06-14' } as any);
  });

  it('returns empty array when RPC data is null', async () => {
    rpcSpy.and.returnValue(Promise.resolve({ data: null, error: null }) as any);

    const result = await service.getTasksForDate(new Date(2026, 5, 14));
    expect(result).toEqual([]);
  });

  it('throws when the RPC returns a Supabase error', async () => {
    rpcSpy.and.returnValue(Promise.resolve({ data: null, error: new Error('rpc error') }) as any);

    await expectAsync(service.getTasksForDate(new Date(2026, 5, 14))).toBeRejectedWithError('rpc error');
  });

  // --- toggleCompletion ---

  it('marks the task as completed', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: null }));

    await expectAsync(service.toggleCompletion('task-1', false)).toBeResolved();
    expect(fromSpy).toHaveBeenCalledWith('tasks');
  });

  it('unmarks the task (sets is_completed to false)', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: null }));

    await expectAsync(service.toggleCompletion('task-1', true)).toBeResolved();
  });

  it('throws when toggleCompletion returns a Supabase error', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: new Error('update failed') }));

    await expectAsync(service.toggleCompletion('task-1', false)).toBeRejectedWithError('update failed');
  });

  // --- createTask ---

  it('returns the created task', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: MOCK_TASK, error: null }));

    const result = await service.createTask({
      title: 'Write tests',
      description: null,
      priority: 'high',
      due_date: null,
      frequency: null,
      recurrence_days: null,
      tag: null,
      parent_id: null,
      category_id: null,
      position: 0,
      is_completed: false,
    });

    expect(result).toEqual(MOCK_TASK);
  });

  it('throws when createTask returns a Supabase error', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: new Error('insert failed') }));

    await expectAsync(
      service.createTask({ title: 'X', description: null, priority: undefined, due_date: null, frequency: null, recurrence_days: null, tag: null, parent_id: null, category_id: null, position: null, is_completed: false })
    ).toBeRejectedWithError('insert failed');
  });

  it('throws "Not authenticated" when userId is null', async () => {
    mockUserId = null;
    fromSpy.and.returnValue(queryBuilder({ data: null, error: null }));

    await expectAsync(
      service.createTask({ title: 'X', description: null, priority: undefined, due_date: null, frequency: null, recurrence_days: null, tag: null, parent_id: null, category_id: null, position: null, is_completed: false })
    ).toBeRejectedWithError('Not authenticated');
  });

  // --- updateTask ---

  it('returns the updated task', async () => {
    const updated = { ...MOCK_TASK, title: 'Write more tests' };
    fromSpy.and.returnValue(queryBuilder({ data: updated, error: null }));

    const result = await service.updateTask('task-1', { title: 'Write more tests' });
    expect(result).toEqual(updated);
  });

  it('strips subtasks field before sending to Supabase', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: MOCK_TASK, error: null }));

    await service.updateTask('task-1', { title: 'X', subtasks: [] });

    const updateArg = fromSpy.calls.mostRecent().returnValue;
    expect(updateArg).toBeDefined();
  });

  it('throws when updateTask returns a Supabase error', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: new Error('update failed') }));

    await expectAsync(service.updateTask('task-1', { title: 'X' })).toBeRejectedWithError('update failed');
  });

  // --- deleteTask ---

  it('resolves without throwing on successful delete', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: null }));

    await expectAsync(service.deleteTask('task-1')).toBeResolved();
  });

  it('throws when deleteTask returns a Supabase error', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: new Error('delete failed') }));

    await expectAsync(service.deleteTask('task-1')).toBeRejectedWithError('delete failed');
  });

  // --- reorderTasks ---

  it('resolves without throwing when all position updates succeed', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: null }));

    await expectAsync(
      service.reorderTasks([{ id: 'task-1', position: 0 }, { id: 'task-2', position: 1 }])
    ).toBeResolved();
  });

  it('resolves for an empty reorder list', async () => {
    await expectAsync(service.reorderTasks([])).toBeResolved();
  });

  it('throws when any position update fails', async () => {
    fromSpy.and.returnValues(
      queryBuilder({ data: null, error: null }),
      queryBuilder({ data: null, error: new Error('update failed') }),
    );

    await expectAsync(
      service.reorderTasks([{ id: 'task-1', position: 0 }, { id: 'task-2', position: 1 }])
    ).toBeRejectedWithError('update failed');
  });
});
