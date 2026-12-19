import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { addOutline, checkmarkOutline } from 'ionicons/icons';
import { LocaleService } from '../../../../core/services/locale/locale.service';
import { formatDuration } from '../../../../shared/utils/time.util';
import { TaskViewModel } from '../../../../store/tasks.store';
import { DayPlan, GapEntry, TimelineEntry } from '../../utils/build-timeline';

/** The day as one line: tasks, habits and calendar events in order, with "now" and free gaps. */
@Component({
  selector: 'app-day-timeline',
  templateUrl: 'day-timeline.component.html',
  styleUrls: ['day-timeline.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, TranslatePipe],
  host: { '[class.wide-time]': 'locale.uses12Hours()' },
})
export class DayTimelineComponent {
  protected readonly locale = inject(LocaleService);
  protected readonly formatDuration = formatDuration;

  plan = input.required<DayPlan>();
  taskToggled = output<string>();
  taskSelected = output<TaskViewModel>();
  habitToggled = output<string>();
  meetOpened = output<string>();
  gapSelected = output<GapEntry>();

  constructor() {
    addIcons({ addOutline, checkmarkOutline });
  }

  protected trackEntry(entry: TimelineEntry): string {
    switch (entry.kind) {
      case 'task':
        return `task-${entry.task.id}`;
      case 'habit':
        return `habit-${entry.habit.id}`;
      case 'event':
        return `event-${entry.event.id}`;
      case 'gap':
        return `gap-${entry.end}`;
      case 'now':
        return 'now';
    }
  }

  protected taskDetail(task: TaskViewModel): string {
    const subtasks = task.subtasks ?? [];
    const parts = [
      task.duration_minutes ? formatDuration(task.duration_minutes) : '',
      subtasks.length ? `${subtasks.filter((s) => s.is_completed).length}/${subtasks.length}` : '',
      task.description ?? '',
    ];
    return parts.filter(Boolean).join(', ');
  }
}
