import { TestBed } from '@angular/core/testing';
import { HabitsSectionComponent } from './habits-section.component';
import { HabitsStore, HabitViewModel } from '../../../../store/habits.store';
import { provideTranslateTesting } from '../../../../shared/testing/provide-translate-testing';

describe('HabitsSectionComponent', () => {
  it('lists each habit as a stop on the line that can be marked', () => {
    const toggleHabitCompletion = jasmine.createSpy('toggleHabitCompletion').and.resolveTo();
    TestBed.configureTestingModule({
      imports: [HabitsSectionComponent],
      providers: [provideTranslateTesting(), { provide: HabitsStore, useValue: { toggleHabitCompletion } }],
    });
    const fixture = TestBed.createComponent(HabitsSectionComponent);
    fixture.componentRef.setInput('habits', [
      { id: 'read', title: 'Read', completed: false },
      { id: 'water', title: 'Water', completed: true },
    ] as HabitViewModel[]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('.stop').length).toBe(2);
    expect(el.querySelector('.stop.done')!.textContent).toContain('Water');
    el.querySelector<HTMLButtonElement>('[role=checkbox][aria-label="Read"]')!.click();
    expect(toggleHabitCompletion).toHaveBeenCalledOnceWith('read');
  });
});
