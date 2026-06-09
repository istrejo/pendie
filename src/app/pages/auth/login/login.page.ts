import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonContent,
  IonInput,
  IonButton,
  IonIcon,
  IonSpinner,
  IonNote,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { lockClosedOutline, eyeOutline, eyeOffOutline, logoApple } from 'ionicons/icons';
import { AuthService } from '@core/services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent,
    IonInput,
    IonButton,
    IonIcon,
    IonSpinner,
    IonNote,
    ReactiveFormsModule,
    RouterLink,
  ],
})
export class LoginPage {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);

  protected isLoading = signal(false);
  protected showPassword = signal(false);
  protected errorMessage = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  constructor() {
    addIcons({ lockClosedOutline, eyeOutline, eyeOffOutline, logoApple });
  }

  get emailCtrl() {
    return this.form.controls.email;
  }

  get passwordCtrl() {
    return this.form.controls.password;
  }

  togglePassword() {
    this.showPassword.update((v) => !v);
  }

  async onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    try {
      const { email, password } = this.form.getRawValue();
      await this.authService.signIn(email, password);
      await this.router.navigate(['/tabs/today']);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('Email not confirmed')) {
        await this.router.navigate(['/confirm'], {
          queryParams: { email: this.emailCtrl.value },
        });
        return;
      }
      this.errorMessage.set(this.mapAuthError(message));
    } finally {
      this.isLoading.set(false);
    }
  }

  async signInWithGoogle() {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.signInWithGoogle();
    } catch {
      this.errorMessage.set('Google sign-in failed. Please try again.');
      this.isLoading.set(false);
    }
  }

  async signInWithApple() {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.signInWithApple();
    } catch {
      this.errorMessage.set('Apple sign-in failed. Please try again.');
      this.isLoading.set(false);
    }
  }

  private mapAuthError(message: string): string {
    if (message.includes('Invalid login credentials')) return 'Invalid email or password.';
    if (message.includes('Email not confirmed')) return 'Please confirm your email first.';
    if (message.includes('rate limit')) return 'Too many attempts. Please wait a moment.';
    return 'Something went wrong. Please try again.';
  }
}
