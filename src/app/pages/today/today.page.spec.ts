import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ModalController, PopoverController } from '@ionic/angular';
import { CalendarService } from '../../core/services/calendar/calendar.service';
import { TodayPage } from './today.page';
import { TasksStore } from '../../store/tasks.store';
import { HabitsStore } from '../../store/habits.store';
import { CalendarStore } from '../../store/calendar.store';
import { provideTranslateTesting } from '../../shared/testing/provide-translate-testing';

describe('TodayPage load state', () => {
  const tasksError = signal<string | null>(null);
  const habitsError = signal<string | null>(null);
  let loadTasks: jasmine.Spy;
  let loadHabits: jasmine.Spy;
  let page: TodayPage;

  beforeEach(() => {
    tasksError.set(null);
    habitsError.set(null);
    loadTasks = jasmine.createSpy('loadTasksForDate').and.resolveTo();
    loadHabits = jasmine.createSpy('loadHabitsForDate').and.resolveTo();

    TestBed.configureTestingModule({
      imports: [TodayPage],
      providers: [
        provideRouter([]),
        provideTranslateTesting(),
        { provide: PopoverController, useValue: {} },
        { provide: ModalController, useValue: {} },
        { provide: CalendarService, useValue: {} },
        {
          provide: TasksStore,
          useValue: { isLoading: signal(false), todayTasks: signal([]), error: tasksError, loadTasksForDate: loadTasks },
        },
        {
          provide: HabitsStore,
          useValue: { isLoading: signal(false), todayHabits: signal([]), error: habitsError, loadHabitsForDate: loadHabits },
        },
        {
          provide: CalendarStore,
          useValue: {
            isLoading: signal(false),
            events: signal([]),
            statusChecked: signal(true),
            checkStatus: jasmine.createSpy('checkStatus'),
            loadEventsForDate: jasmine.createSpy('loadEventsForDate').and.resolveTo(),
          },
        },
      ],
    });
    TestBed.overrideComponent(TodayPage, { set: { template: '', imports: [] } });
    page = TestBed.createComponent(TodayPage).componentInstance;
  });

  it('shows the empty state when everything loaded and the day has nothing', () => {
    expect(page.isEmptyState()).toBeTrue();
    expect(page.hasLoadError()).toBeFalse();
  });

  it('reports an error instead of an empty day when tasks fail to load', () => {
    tasksError.set('network');
    expect(page.hasLoadError()).toBeTrue();
    expect(page.isEmptyState()).toBeFalse();
  });

  it('reports an error instead of an empty day when habits fail to load', () => {
    habitsError.set('network');
    expect(page.hasLoadError()).toBeTrue();
    expect(page.isEmptyState()).toBeFalse();
  });

  it('keeps the line visible on an empty day', () => {
    expect(page.showTimeline()).toBeTrue();
  });

  it('does not present the day as free when loading failed', () => {
    tasksError.set('network');
    expect(page.showTimeline()).toBeFalse();
  });

  it('retry reloads tasks and habits for the selected date', () => {
    page.retry();
    expect(loadTasks).toHaveBeenCalledWith(page.selectedDate());
    expect(loadHabits).toHaveBeenCalledWith(page.selectedDate());
  });

  it('reloads when the user comes back, but not on the first entry', () => {
    page.ionViewWillEnter();
    expect(loadTasks).not.toHaveBeenCalled();
    page.ionViewWillEnter();
    expect(loadTasks).toHaveBeenCalledTimes(1);
    expect(loadHabits).toHaveBeenCalledTimes(1);
  });

  it('offers a way back only when today is outside the visible week', () => {
    expect(page.showBackToToday()).toBeFalse();
    page.selectedDate.set(new Date(2020, 0, 1));
    expect(page.showBackToToday()).toBeTrue();
    page.onHeaderAction('today');
    expect(page.showBackToToday()).toBeFalse();
  });
});
