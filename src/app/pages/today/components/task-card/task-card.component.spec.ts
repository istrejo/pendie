import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TaskCardComponent } from './task-card.component';
import { TaskViewModel } from '../../../../store/tasks.store';
import { provideTranslateTesting } from '../../../../shared/testing/provide-translate-testing';

describe('TaskCardComponent', () => {
  let fixture: ComponentFixture<TaskCardComponent>;
  let el: HTMLElement;

  function render(task: Partial<TaskViewModel>): void {
    TestBed.configureTestingModule({ imports: [TaskCardComponent], providers: [provideTranslateTesting()] });
    fixture = TestBed.createComponent(TaskCardComponent);
    fixture.componentRef.setInput('task', { id: 't', title: 'Buy coffee', is_completed: false, ...task });
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  }

  it('is a stop on the line, with separate controls to complete and to open it', () => {
    render({});
    const toggled = jasmine.createSpy('toggled');
    const selected = jasmine.createSpy('selected');
    fixture.componentInstance.toggled.subscribe(toggled);
    fixture.componentInstance.selected.subscribe(selected);

    expect(el.querySelector('.stop .node')).not.toBeNull();
    el.querySelector<HTMLButtonElement>('[role=checkbox][aria-label="Buy coffee"]')!.click();
    expect(toggled).toHaveBeenCalledOnceWith('t');
    expect(selected).not.toHaveBeenCalled();
    el.querySelector<HTMLButtonElement>('.text--btn')!.click();
    expect(selected).toHaveBeenCalledOnceWith('t');
  });

  it('marks a completed task as done', () => {
    render({ is_completed: true });
    expect(el.querySelector('.stop.done')).not.toBeNull();
    expect(el.querySelector('[role=checkbox]')!.getAttribute('aria-checked')).toBe('true');
  });

  it('keeps subtask progress and lets each subtask be toggled', () => {
    const subtasks = [
      { id: 'a', title: 'Beans', is_completed: true },
      { id: 'b', title: 'Milk', is_completed: false },
    ] as TaskViewModel['subtasks'];
    render({ subtasks });
    const toggled = jasmine.createSpy('subtaskToggled');
    fixture.componentInstance.subtaskToggled.subscribe(toggled);

    expect(el.querySelector('app-progress-ring')).not.toBeNull();
    el.querySelectorAll<HTMLButtonElement>('.subtask')[1].click();
    expect(toggled).toHaveBeenCalledOnceWith({ subtaskId: 'b', currentState: false });
  });
});
