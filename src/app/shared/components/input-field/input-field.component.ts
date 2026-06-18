import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  computed,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
  NgControl,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { merge } from 'rxjs';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';

let nextId = 0;

@Component({
  selector: 'app-input-field',
  templateUrl: 'input-field.component.html',
  styleUrls: ['input-field.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, ReactiveFormsModule, TranslatePipe],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => InputFieldComponent),
    multi: true,
  }],
})
export class InputFieldComponent implements ControlValueAccessor, AfterViewInit {
  // ─── Inputs ───────────────────────────────────────────────────────────────

  readonly label = input.required<string>();
  readonly variant = input<'fixed'>('fixed');
  readonly type = input<string>('text');
  readonly placeholder = input<string>('');
  readonly autocomplete = input<string>('off');
  readonly error = input<string | null>(null);
  readonly hint = input<string | null>(null);
  readonly disabled = input<boolean>(false);
  readonly id = input<string>(`input-field-${nextId++}`);
  readonly iconStart = input<string | null>(null);
  readonly iconEnd = input<string | null>(null);
  readonly errorMessages = input<Record<string, string>>({});

  // ─── Outputs ──────────────────────────────────────────────────────────────

  readonly iconEndClick = output<void>();

  // ─── Lazy NgControl — injected via Injector to avoid NG_VALUE_ACCESSOR circular dep ──

  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  // ─── Internal state ───────────────────────────────────────────────────────

  protected readonly value = signal('');
  protected readonly isDisabled = signal(false);
  protected readonly focused = signal(false);
  protected readonly hasValue = signal(false);

  private readonly controlTouched = signal(false);
  private readonly controlErrors = signal<ValidationErrors | null>(null);

  // ─── Resolved error: explicit input wins, then auto-derive from control ───

  protected readonly resolvedError = computed<string | null>(() => {
    const explicit = this.error();
    if (explicit) return explicit;

    if (!this.controlTouched()) return null;

    const errors = this.controlErrors();
    if (!errors) return null;

    const msgs = this.errorMessages();
    if (errors['required'])  return msgs['required']  ?? 'This field is required.';
    if (errors['email'])     return msgs['email']      ?? 'Enter a valid email address.';
    if (errors['minlength']) return msgs['minlength']  ?? `Minimum ${(errors['minlength'] as { requiredLength: number }).requiredLength} characters.`;
    if (errors['maxlength']) return msgs['maxlength']  ?? `Maximum ${(errors['maxlength'] as { requiredLength: number }).requiredLength} characters.`;

    const firstKey = Object.keys(errors)[0];
    return msgs[firstKey] ?? null;
  });

  // ─── ControlValueAccessor ─────────────────────────────────────────────────

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  ngAfterViewInit(): void {
    const ctrl = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
    if (!ctrl) return;

    merge(ctrl.statusChanges, ctrl.valueChanges)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.controlTouched.set(ctrl.touched);
        this.controlErrors.set(ctrl.errors);
      });
  }

  writeValue(value: string): void {
    const next = value ?? '';
    this.value.set(next);
    this.hasValue.set(!!next);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  // ─── Event handlers ───────────────────────────────────────────────────────

  protected onInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.hasValue.set(!!target.value);
    this.onChange(target.value);
  }

  protected onFocus(): void {
    this.focused.set(true);
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.onTouched();
    const ctrl = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
    if (ctrl) {
      this.controlTouched.set(ctrl.touched);
      this.controlErrors.set(ctrl.errors);
    }
  }

  protected onIconEndClick(): void {
    this.iconEndClick.emit();
  }
}
