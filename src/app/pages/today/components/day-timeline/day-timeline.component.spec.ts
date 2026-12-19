import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DayTimelineComponent } from './day-timeline.component';
import { buildTimeline, GapEntry } from '../../utils/build-timeline';
import { TaskViewModel } from '../../../../store/tasks.store';
import { HabitViewModel } from '../../../../store/habits.store';
import { provideTranslateTesting } from '../../../../shared/testing/provide-translate-testing';

describe('DayTimelineComponent', () => {
  let fixture: ComponentFixture<DayTimelineComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [DayTimelineComponent], providers: [provideTranslateTesting()] });
    fixture = TestBed.createComponent(DayTimelineComponent);
    fixture.componentRef.setInput(
      'plan',
      buildTimeline({
        date: new Date(2026, 11, 17),
        now: new Date(2026, 11, 17, 9, 0),
        habits: [{ id: 'h', title: 'Meditate', scheduled_time: '07:30:00', completed: true } as HabitViewModel],
        tasks: [
          { id: 't', title: 'Send proposal', scheduled_time: '11:00:00', priority: 'high' } as TaskViewModel,
          { id: 'free', title: 'Buy coffee', scheduled_time: null, duration_minutes: 15 } as TaskViewModel,
        ],
        events: [],
      }),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  it('renders done items, now, the free gap with a suggestion, and the next task', () => {
    const text = el.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('9:00 AM now');
    expect(text).toContain('2 h free');
    expect(text).toContain('“Buy coffee” fits');
    expect(el.querySelector('[role=checkbox][aria-checked=true]')!.getAttribute('aria-label')).toBe('Meditate');
  });

  it('emits the gap so the sheet can open with its time', () => {
    let gap: GapEntry | undefined;
    fixture.componentInstance.gapSelected.subscribe((g) => (gap = g));
    el.querySelector<HTMLButtonElement>('.gap')!.click();
    expect(gap!.start).toBe(540);
    expect(gap!.suggestion!.id).toBe('free');
  });

  it('toggles and opens a task from separate controls', () => {
    const toggled = jasmine.createSpy('toggled');
    const selected = jasmine.createSpy('selected');
    fixture.componentInstance.taskToggled.subscribe(toggled);
    fixture.componentInstance.taskSelected.subscribe(selected);
    el.querySelector<HTMLButtonElement>('[aria-label="Send proposal"]')!.click();
    expect(toggled).toHaveBeenCalledOnceWith('t');
    expect(selected).not.toHaveBeenCalled();
    el.querySelector<HTMLButtonElement>('.text--btn')!.click();
    expect(selected).toHaveBeenCalledTimes(1);
  });
});
