import { Injectable } from '@angular/core';
import { supabase } from '../../api/supabase.client';
import { Capacitor } from '@capacitor/core';
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';
import { AppleSignIn, SignInScope } from '@capawesome/capacitor-apple-sign-in';


const GOOGLE_WEB_CLIENT_ID = '486844698196-4bi8in3k5dsugqqi63gub7g89f6p3ffd.apps.googleusercontent.com';

@Injectable({ providedIn: 'root' })
export class AuthService {

  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async signUp(email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  }

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  async resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
  }

  async getSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  }

  async signInWithGoogle(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await GoogleSignIn.initialize({ clientId: GOOGLE_WEB_CLIENT_ID });
      const { idToken } = await GoogleSignIn.signIn();
      if (!idToken) throw new Error('Google Sign-In did not return an ID token.');
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
      if (error) throw error;
    } else {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/tabs/today` },
      });
      if (error) throw error;
    }
  }

  async signInWithApple(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      const { idToken } = await AppleSignIn.signIn({
        scopes: [SignInScope.Email, SignInScope.FullName],
      });
      if (!idToken) throw new Error('Apple Sign-In did not return an ID token.');
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: idToken });
      if (error) throw error;
    } else {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: { redirectTo: `${window.location.origin}/tabs/today` },
      });
      if (error) throw error;
    }
  }

  onAuthStateChange(callback: Parameters<typeof supabase.auth.onAuthStateChange>[0]) {
    return supabase.auth.onAuthStateChange(callback);
  }
}
