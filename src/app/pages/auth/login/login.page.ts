import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonContent,
  IonButton,
  IonIcon,
  IonSpinner,
} from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { lockClosedOutline, eyeOutline, eyeOffOutline, sunnyOutline, moonOutline } from 'ionicons/icons';
import { AuthService } from '@core/services/auth/auth.service';
import { ThemeService } from '@core/services/theme/theme.service';
import { InputFieldComponent } from '@shared/components/input-field/input-field.component';

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner,
    ReactiveFormsModule,
    RouterLink,
    InputFieldComponent,
    TranslatePipe,
  ],
})
export class LoginPage implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);

  protected isLoading = signal(false);
  protected showPassword = signal(false);
  protected errorMessage = signal<string | null>(null);

  form!: FormGroup<{
    email: FormControl<string>;
    password: FormControl<string>;
  }>;

  protected themeService = inject(ThemeService);

  constructor() {
    addIcons({ lockClosedOutline, eyeOutline, eyeOffOutline, sunnyOutline, moonOutline });
  }

  ngOnInit(): void {
    this.form = this.fb.nonNullable.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  togglePassword() {
    this.showPassword.update((v) => !v);
  }

  async signInWithGoogle(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.signInWithGoogle();
      await this.router.navigate(['/tabs/today']);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      this.errorMessage.set(this.mapAuthError(message));
    } finally {
      this.isLoading.set(false);
    }
  }

  async signInWithApple(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.signInWithApple();
      await this.router.navigate(['/tabs/today']);
    } catch (err: unknown) {
      // DEBUG: show raw error to diagnose Apple Sign-In issues
      const message = err instanceof Error
        ? `${err.message} | ${JSON.stringify(err)}`
        : JSON.stringify(err);
      this.errorMessage.set(message);
    } finally {
      this.isLoading.set(false);
    }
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
          queryParams: { email: this.form.controls.email.value },
        });
        return;
      }
      this.errorMessage.set(this.mapAuthError(message));
    } finally {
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
