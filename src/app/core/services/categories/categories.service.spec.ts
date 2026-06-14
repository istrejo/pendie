import { TestBed } from '@angular/core/testing';
import { CategoriesService } from './categories.service';
import { supabase } from '../../api/supabase.client';
import { AuthStore } from '../../../store/auth.store';
import { Tables } from '../../../shared/types/database.types';

type Category = Tables<'categories'>;

function queryBuilder(result: { data: any; error: any }) {
  const b: any = {
    select: () => b,
    insert: () => b,
    update: () => b,
    delete: () => b,
    eq: () => b,
    order: () => b,
    single: () => Promise.resolve(result),
    maybeSingle: () => Promise.resolve(result),
    then: (resolve: any, reject?: any) =>
      Promise.resolve(result).then(resolve, reject),
    catch: (onRejected: any) => Promise.resolve(result).catch(onRejected),
  };
  return b;
}

const MOCK_CATEGORY: Category = {
  id: 'cat-1',
  name: 'Work',
  color: '#ff0000',
  icon: 'briefcase',
  user_id: 'user-1',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('CategoriesService', () => {
  let service: CategoriesService;
  let fromSpy: jasmine.Spy;
  let mockUserId: string | null;

  beforeEach(() => {
    mockUserId = 'user-1';
    TestBed.configureTestingModule({
      providers: [
        CategoriesService,
        { provide: AuthStore, useValue: { userId: () => mockUserId } },
      ],
    });
    service = TestBed.inject(CategoriesService);
    fromSpy = spyOn(supabase, 'from');
  });

  // --- getCategories ---

  it('returns a list of categories on success', async () => {
    fromSpy.and.returnValue(
      queryBuilder({ data: [MOCK_CATEGORY], error: null }),
    );

    const result = await service.getCategories();
    expect(result).toEqual([MOCK_CATEGORY]);
  });

  it('returns an empty array when data is null', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: null }));

    const result = await service.getCategories();
    expect(result).toEqual([]);
  });

  it('throws when getCategories returns a Supabase error', async () => {
    fromSpy.and.returnValue(
      queryBuilder({ data: null, error: new Error('db error') }),
    );

    await expectAsync(service.getCategories()).toBeRejectedWithError(
      'db error',
    );
  });

  // --- createCategory ---

  it('returns the created category', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: MOCK_CATEGORY, error: null }));

    const result = await service.createCategory({
      name: 'Work',
      color: '#ff0000',
      icon: 'briefcase',
    });
    expect(result).toEqual(MOCK_CATEGORY);
  });

  it('throws when createCategory returns a Supabase error', async () => {
    fromSpy.and.returnValue(
      queryBuilder({ data: null, error: new Error('insert failed') }),
    );

    await expectAsync(
      service.createCategory({ name: 'X', color: '#fff', icon: 'x' }),
    ).toBeRejectedWithError('insert failed');
  });

  it('throws "Not authenticated" when userId is null', async () => {
    mockUserId = null;
    fromSpy.and.returnValue(queryBuilder({ data: null, error: null }));

    await expectAsync(
      service.createCategory({ name: 'X', color: '#fff', icon: 'x' }),
    ).toBeRejectedWithError('Not authenticated');
  });

  // --- updateCategory ---

  it('returns the updated category', async () => {
    const updated: Category = { ...MOCK_CATEGORY, name: 'Personal' };
    fromSpy.and.returnValue(queryBuilder({ data: updated, error: null }));

    const result = await service.updateCategory('cat-1', { name: 'Personal' });
    expect(result).toEqual(updated);
  });

  it('throws when updateCategory returns a Supabase error', async () => {
    fromSpy.and.returnValue(
      queryBuilder({ data: null, error: new Error('update failed') }),
    );

    await expectAsync(
      service.updateCategory('cat-1', { name: 'X' }),
    ).toBeRejectedWithError('update failed');
  });

  // --- deleteCategory ---

  it('resolves without throwing on successful delete', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: null }));

    await expectAsync(service.deleteCategory('cat-1')).toBeResolved();
  });

  it('throws when deleteCategory returns a Supabase error', async () => {
    fromSpy.and.returnValue(
      queryBuilder({ data: null, error: new Error('delete failed') }),
    );

    await expectAsync(service.deleteCategory('cat-1')).toBeRejectedWithError(
      'delete failed',
    );
  });
});
