import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalController } from '@ionic/angular';
import { HabitWeek } from '../../../../core/services/habits/habits.service';
import { provideTranslateTesting } from '../../../../shared/testing/provide-translate-testing';
import { HabitsStore } from '../../../../store/habits.store';
import { CreateHabitModalComponent } from './create-habit-modal.component';

describe('CreateHabitModalComponent', () => {
  const habit = { id: 'h1', title: 'Read', color: 'study', recurrence_days: 127, scheduled_time: null } as HabitWeek;
  let store: jasmine.SpyObj<{ createHabit: () => Promise<void>; updateHabit: () => Promise<void> }>;
  let modal: jasmine.SpyObj<ModalController>;
  let fixture: ComponentFixture<CreateHabitModalComponent>;

  const alert = () => fixture.nativeElement.querySelector('[role=alert]');

  async function submit(): Promise<void> {
    await fixture.componentInstance.onSubmit();
    fixture.detectChanges();
  }

  beforeEach(() => {
    store = jasmine.createSpyObj('HabitsStore', ['createHabit', 'updateHabit']);
    modal = jasmine.createSpyObj('ModalController', ['dismiss']);
    TestBed.configureTestingModule({
      imports: [CreateHabitModalComponent],
      providers: [
        { provide: HabitsStore, useValue: store },
        { provide: ModalController, useValue: modal },
        provideTranslateTesting(),
      ],
    });
    fixture = TestBed.createComponent(CreateHabitModalComponent);
  });

  for (const mode of ['edit', 'create'] as const) {
    it(`keeps what was typed and says so when saving fails (${mode})`, async () => {
      const save = mode === 'edit' ? store.updateHabit : store.createHabit;
      if (mode === 'edit') fixture.componentInstance.habitToEdit = habit;
      fixture.detectChanges();
      fixture.componentInstance.form.controls.title.setValue('Read more');
      expect(alert()).toBeNull();

      save.and.rejectWith(new Error('offline'));
      await submit();
      expect(modal.dismiss).not.toHaveBeenCalled();
      expect(alert()).not.toBeNull();
      expect(fixture.componentInstance.form.controls.title.value).toBe('Read more');

      save.and.resolveTo();
      await submit();
      expect(alert()).toBeNull();
      expect(modal.dismiss).toHaveBeenCalledTimes(1);
    });
  }
});
