import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FocusSessionPage } from './focus-session.page';
import { PomodoroNativeService } from '../services/pomodoro-native.service';
import { HabitsStore, HabitViewModel } from '../../../store/habits.store';
import { PomodoroStore } from '../../../store/pomodoro.store';
import { TasksStore } from '../../../store/tasks.store';
import { provideTranslateTesting } from '../../../shared/testing/provide-translate-testing';

describe('FocusSessionPage', () => {
  let fixture: ComponentFixture<FocusSessionPage>;
  let store: InstanceType<typeof PomodoroStore>;
  let toggleTask: jasmine.Spy;
  let navigate: jasmine.Spy;
  const habits = signal<HabitViewModel[]>([]);

  async function settle(): Promise<HTMLElement> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    toggleTask = jasmine.createSpy('toggleTaskCompletion').and.resolveTo();
    habits.set([
      { id: 'done', title: 'Meditate', completed: true } as HabitViewModel,
      { id: 'water', title: 'Drink water', completed: false } as HabitViewModel,
    ]);
    TestBed.configureTestingModule({
      imports: [FocusSessionPage],
      providers: [
        provideRouter([]),
        provideTranslateTesting(),
        {
          provide: PomodoroNativeService,
          useValue: jasmine.createSpyObj('native', ['startNativeSession', 'pauseNativeSession', 'endNativeSession']),
        },
        {
          provide: TasksStore,
          useValue: { todayTasks: signal([{ id: 't', title: 'Write', is_completed: false }]), toggleTaskCompletion: toggleTask },
        },
        {
          provide: HabitsStore,
          useValue: {
            todayHabits: habits,
            loadHabitsForDate: () => Promise.resolve(),
            toggleHabitCompletion: (id: string) =>
              habits.update((all) => all.map((h) => (h.id === id ? { ...h, completed: !h.completed } : h))),
          },
        },
      ],
    });
    store = TestBed.inject(PomodoroStore);
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    store.setFocusTask({ id: 't', title: 'Write' });
    store.startTimer();
    fixture = TestBed.createComponent(FocusSessionPage);
  });

  afterEach(() => store.endSession());

  it('finishing marks the task done, ends the session and leaves', async () => {
    const el = await settle();
    expect(el.querySelector('h1')!.textContent).toContain('Write');
    el.querySelector<HTMLButtonElement>('.secondary .text-btn')!.click();
    expect(toggleTask).toHaveBeenCalledOnceWith('t');
    expect(store.isActive()).toBeFalse();
    expect(navigate).toHaveBeenCalledWith(['/tabs/pomodoro']);
  });

  it('leaving the screen keeps the timer running', () => {
    fixture.componentInstance.minimize();
    expect(store.isRunning()).toBeTrue();
  });

  it('offers pending habits on the break and keeps one visible after marking it', async () => {
    store.skipSession();
    await settle();
    const el = await settle();
    const items = () => Array.from(el.querySelectorAll('.habit'), (h) => h.textContent!.trim());
    expect(items()).toEqual(['Drink water']);
    el.querySelector<HTMLButtonElement>('.habit')!.click();
    await settle();
    expect(items()).toEqual(['Drink water']);
    expect(el.querySelector('.habit')!.getAttribute('aria-checked')).toBe('true');
  });

  it('goes back to a running focus session from the break', async () => {
    store.skipSession();
    await settle();
    fixture.componentInstance.backToWork();
    expect(store.sessionType()).toBe('focus');
    expect(store.isRunning()).toBeTrue();
  });
});
