import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { supabase } from '../../api/supabase.client';
import { Capacitor } from '@capacitor/core';
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [AuthService] });
    service = TestBed.inject(AuthService);
  });

  // --- signIn ---

  it('returns auth data on success', async () => {
    const mockData: any = { user: { id: 'u1' }, session: { access_token: 'tok' } };
    spyOn(supabase.auth, 'signInWithPassword').and.returnValue(
      Promise.resolve({ data: mockData, error: null }) as any
    );

    const result = await service.signIn('a@b.com', 'pass');
    expect(result as any).toEqual(mockData);
  });

  it('throws when signIn returns a Supabase error', async () => {
    spyOn(supabase.auth, 'signInWithPassword').and.returnValue(
      Promise.resolve({ data: {} as any, error: new Error('invalid credentials') }) as any
    );

    await expectAsync(service.signIn('a@b.com', 'wrong')).toBeRejectedWithError('invalid credentials');
  });

  // --- signUp ---

  it('returns auth data on successful sign-up', async () => {
    const mockData: any = { user: { id: 'u2' }, session: null };
    spyOn(supabase.auth, 'signUp').and.returnValue(
      Promise.resolve({ data: mockData, error: null }) as any
    );

    const result = await service.signUp('new@b.com', 'pass');
    expect(result as any).toEqual(mockData);
  });

  it('throws when signUp returns a Supabase error', async () => {
    spyOn(supabase.auth, 'signUp').and.returnValue(
      Promise.resolve({ data: {} as any, error: new Error('email exists') }) as any
    );

    await expectAsync(service.signUp('dup@b.com', 'pass')).toBeRejectedWithError('email exists');
  });

  // --- signOut ---

  it('resolves without throwing on successful sign-out', async () => {
    spyOn(supabase.auth, 'signOut').and.returnValue(
      Promise.resolve({ error: null }) as any
    );
    await expectAsync(service.signOut()).toBeResolved();
  });

  it('throws when signOut returns a Supabase error', async () => {
    spyOn(supabase.auth, 'signOut').and.returnValue(
      Promise.resolve({ error: new Error('sign out failed') }) as any
    );

    await expectAsync(service.signOut()).toBeRejectedWithError('sign out failed');
  });

  // --- resetPassword ---

  it('resolves without throwing on successful password reset', async () => {
    spyOn(supabase.auth, 'resetPasswordForEmail').and.returnValue(
      Promise.resolve({ data: {}, error: null }) as any
    );

    await expectAsync(service.resetPassword('a@b.com')).toBeResolved();
  });

  it('throws when resetPassword returns a Supabase error', async () => {
    spyOn(supabase.auth, 'resetPasswordForEmail').and.returnValue(
      Promise.resolve({ data: {}, error: new Error('reset failed') }) as any
    );

    await expectAsync(service.resetPassword('a@b.com')).toBeRejectedWithError('reset failed');
  });

  // --- getSession ---

  it('returns the active session', async () => {
    const mockSession: any = { user: { id: 'u1' }, access_token: 'tok' };
    spyOn(supabase.auth, 'getSession').and.returnValue(
      Promise.resolve({ data: { session: mockSession }, error: null }) as any
    );

    const result = await service.getSession();
    expect(result as any).toEqual(mockSession);
  });

  it('throws when getSession returns a Supabase error', async () => {
    spyOn(supabase.auth, 'getSession').and.returnValue(
      Promise.resolve({ data: { session: null }, error: new Error('session error') }) as any
    );

    await expectAsync(service.getSession()).toBeRejectedWithError('session error');
  });

  // --- signInWithGoogle (web) ---

  it('calls signInWithOAuth with provider google on web platform', async () => {
    spyOn(Capacitor, 'isNativePlatform').and.returnValue(false);
    const oauthSpy = spyOn(supabase.auth, 'signInWithOAuth').and.returnValue(
      Promise.resolve({ data: {} as any, error: null }) as any
    );

    await service.signInWithGoogle();

    expect(oauthSpy).toHaveBeenCalledWith(jasmine.objectContaining({ provider: 'google' }));
  });

  it('throws when OAuth returns a Supabase error', async () => {
    spyOn(Capacitor, 'isNativePlatform').and.returnValue(false);
    spyOn(supabase.auth, 'signInWithOAuth').and.returnValue(
      Promise.resolve({ data: {} as any, error: new Error('oauth failed') }) as any
    );

    await expectAsync(service.signInWithGoogle()).toBeRejectedWithError('oauth failed');
  });

  // --- signInWithGoogle (native) ---

  // NOTE: GoogleSignIn from @capawesome/capacitor-google-sign-in uses Capacitor's
  // JS Proxy, which intercepts both spyOn() and direct property assignment. These
  // tests are marked as pending until the service is refactored to accept
  // GoogleSignIn via an InjectionToken so tests can provide a test double via DI.
  xit('uses native GoogleSignIn plugin and calls signInWithIdToken (pending: Capacitor Proxy blocks mock)');
  xit('throws when native Google Sign-In returns no ID token (pending: Capacitor Proxy blocks mock)');
  xit('throws when signInWithIdToken returns a Supabase error (pending: Capacitor Proxy blocks mock)');

  // --- onAuthStateChange ---

  it('delegates to supabase.auth.onAuthStateChange and returns its result', () => {
    const callback = jasmine.createSpy('callback');
    const mockSub = { data: { subscription: { unsubscribe: jasmine.createSpy() } } } as any;
    spyOn(supabase.auth, 'onAuthStateChange').and.returnValue(mockSub);

    const result = service.onAuthStateChange(callback);
    expect(supabase.auth.onAuthStateChange).toHaveBeenCalledWith(callback);
    expect(result).toBe(mockSub);
  });
});
