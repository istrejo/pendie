import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonContent,
  IonButton,
  IonSpinner,
} from '@ionic/angular/standalone';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { eyeOutline, eyeOffOutline } from 'ionicons/icons';
import { AuthService } from '@core/services/auth/auth.service';
import { InputFieldComponent } from '@shared/components/input-field/input-field.component';

@Component({
  selector: 'app-signup',
  templateUrl: 'signup.page.html',
  styleUrls: ['signup.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent,
    IonButton,
    IonSpinner,
    ReactiveFormsModule,
    RouterLink,
    InputFieldComponent,
    TranslatePipe,
  ],
})
export class SignupPage implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private translateSvc = inject(TranslateService);

  protected isLoading = signal(false);
  protected showPassword = signal(false);
  protected showConfirmPassword = signal(false);
  protected errorMessage = signal<string | null>(null);

  form!: FormGroup<{
    fullName: FormControl<string>;
    email: FormControl<string>;
    password: FormControl<string>;
    confirmPassword: FormControl<string>;
  }>;

  constructor() {
    addIcons({ eyeOutline, eyeOffOutline });
  }

  ngOnInit(): void {
    this.form = this.fb.nonNullable.group(
      {
        fullName: ['', [Validators.required]],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: this.passwordMatchValidator }
    );
  }

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    if (!password || !confirm) return null;
    return password === confirm ? null : { passwordMismatch: true };
  }

  get confirmPasswordError(): string | null {
    const ctrl = this.form.controls.confirmPassword;
    if (!ctrl.touched) return null;
    // passwordMismatch lives on the parent group — not readable via NgControl inside the component
    if (this.form.hasError('passwordMismatch')) return this.translateSvc.instant('errors.passwords_mismatch');
    return null;
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update((v) => !v);
  }

  async signUpWithGoogle(): Promise<void> {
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

  async signUpWithApple(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.signInWithApple();
      await this.router.navigate(['/tabs/today']);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      this.errorMessage.set(this.mapAuthError(message));
    } finally {
      this.isLoading.set(false);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    try {
      const { email, password } = this.form.getRawValue();
      await this.authService.signUp(email, password);
      await this.router.navigate(['/confirm'], {
        queryParams: { email },
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      this.errorMessage.set(this.mapAuthError(message));
    } finally {
      this.isLoading.set(false);
    }
  }

  private mapAuthError(message: string): string {
    if (message.includes('already registered') || message.includes('already exists')) {
      return 'An account with this email already exists.';
    }
    if (message.includes('rate limit')) return 'Too many attempts. Please wait a moment.';
    return 'Something went wrong. Please try again.';
  }
}
