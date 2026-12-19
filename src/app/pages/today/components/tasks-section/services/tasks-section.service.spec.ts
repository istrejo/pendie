import { ModalController } from '@ionic/angular';
import { TestBed } from '@angular/core/testing';
import { TasksSectionService } from './tasks-section.service';
import { TasksStore } from '../../../../../store/tasks.store';

describe('TasksSectionService', () => {
  let service: TasksSectionService;
  let storeSpy: jasmine.SpyObj<InstanceType<typeof TasksStore>>;

  beforeEach(() => {
    storeSpy = jasmine.createSpyObj('TasksStore', [
      'todayTasks',
      'toggleTaskCompletion',
      'setAllSubtasksCompletion',
      'toggleSubtaskCompletion',
      'silentRefresh',
      'preserveDisplayOrder',
      'selectedDate',
    ]);

    TestBed.configureTestingModule({
      providers: [
        { provide: ModalController, useValue: {} },
        TasksSectionService,
        { provide: TasksStore, useValue: storeSpy },
      ],
    });

    service = TestBed.inject(TasksSectionService);
  });

  describe('handleTaskToggle', () => {
    it('toggles the task', () => {
      storeSpy.todayTasks.and.returnValue([{ id: '1', is_completed: false, subtasks: [] } as any]);
      service.handleTaskToggle('1');
      expect(storeSpy.toggleTaskCompletion).toHaveBeenCalledWith('1');
    });

    it('cascades to subtasks when task has subtasks', () => {
      const subtasks = [{ id: 'sub1', is_completed: false }];
      storeSpy.todayTasks.and.returnValue([{ id: '1', is_completed: false, subtasks } as any]);
      service.handleTaskToggle('1');
      expect(storeSpy.setAllSubtasksCompletion).toHaveBeenCalledWith('1', true);
    });

    it('does not cascade when task has no subtasks', () => {
      storeSpy.todayTasks.and.returnValue([{ id: '1', is_completed: false, subtasks: [] } as any]);
      service.handleTaskToggle('1');
      expect(storeSpy.setAllSubtasksCompletion).not.toHaveBeenCalled();
    });
  });

  describe('handleSubtaskToggle', () => {
    it('toggles the subtask', () => {
      const subtasks = [{ id: 'sub1', is_completed: false }];
      storeSpy.todayTasks.and.returnValue([{ id: 'p1', is_completed: false, subtasks } as any]);
      service.handleSubtaskToggle('p1', 'sub1', false);
      expect(storeSpy.toggleSubtaskCompletion).toHaveBeenCalledWith('p1', 'sub1', false);
    });

    it('marks parent complete when all subtasks are complete', () => {
      const subtasks = [{ id: 'sub1', is_completed: true }];
      storeSpy.todayTasks.and.returnValue([{ id: 'p1', is_completed: false, subtasks } as any]);
      service.handleSubtaskToggle('p1', 'sub1', false);
      expect(storeSpy.toggleTaskCompletion).toHaveBeenCalledWith('p1');
    });

    it('does not sync parent when completion states already match', () => {
      const subtasks = [{ id: 'sub1', is_completed: false }];
      storeSpy.todayTasks.and.returnValue([{ id: 'p1', is_completed: false, subtasks } as any]);
      service.handleSubtaskToggle('p1', 'sub1', true);
      expect(storeSpy.toggleTaskCompletion).not.toHaveBeenCalled();
    });
  });

  describe('afterSheetDismiss', () => {
    it('refreshes, preserves order, and reconciles', async () => {
      storeSpy.selectedDate.and.returnValue(new Date());
      storeSpy.silentRefresh.and.resolveTo();
      storeSpy.todayTasks.and.returnValue([]);

      await service.afterSheetDismiss(['1', '2']);

      expect(storeSpy.silentRefresh).toHaveBeenCalled();
      expect(storeSpy.preserveDisplayOrder).toHaveBeenCalledWith(['1', '2']);
    });
  });
});
