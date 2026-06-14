import { TestBed } from '@angular/core/testing';
import { ProfilesService } from './profiles.service';
import { supabase } from '../../api/supabase.client';
import { Tables } from '../../../shared/types/database.types';

type Profile = Tables<'profiles'>;

function queryBuilder(result: { data: any; error: any }) {
  const b: any = {
    select: () => b,
    update: () => b,
    eq: () => b,
    single: () => Promise.resolve(result),
    then: (resolve: any, reject?: any) => Promise.resolve(result).then(resolve, reject),
    catch: (onRejected: any) => Promise.resolve(result).catch(onRejected),
  };
  return b;
}

const MOCK_PROFILE: Profile = {
  id: 'user-1',
  full_name: 'Test User',
  avatar_url: null,
  username: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  theme_preference: 'system',
  pomodoro_work_duration: 25,
  pomodoro_short_break: 5,
  pomodoro_long_break: 15,
  total_score: 0,
};

describe('ProfilesService', () => {
  let service: ProfilesService;
  let fromSpy: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [ProfilesService] });
    service = TestBed.inject(ProfilesService);
    fromSpy = spyOn(supabase, 'from');
  });

  // --- getProfile ---

  it('returns the user profile', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: MOCK_PROFILE, error: null }));

    const result = await service.getProfile();
    expect(result).toEqual(MOCK_PROFILE);
  });

  it('throws when getProfile returns a Supabase error', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: new Error('not found') }));

    await expectAsync(service.getProfile()).toBeRejectedWithError('not found');
  });

  // --- updateProfile ---

  it('returns the updated profile', async () => {
    const updated: Profile = { ...MOCK_PROFILE, full_name: 'Updated User' };
    fromSpy.and.returnValue(queryBuilder({ data: updated, error: null }));

    const result = await service.updateProfile({ full_name: 'Updated User' });
    expect(result).toEqual(updated);
  });

  it('throws when updateProfile returns a Supabase error', async () => {
    fromSpy.and.returnValue(queryBuilder({ data: null, error: new Error('update failed') }));

    await expectAsync(service.updateProfile({ full_name: 'X' })).toBeRejectedWithError('update failed');
  });
});
