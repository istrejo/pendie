import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ModalController } from '@ionic/angular';
import { signal } from '@angular/core';
import { TasksSectionComponent } from './tasks-section.component';
import { TasksStore } from '../../../../store/tasks.store';
import { CreateTaskSheetComponent } from '../create-task-sheet/create-task-sheet.component';
import { provideTranslateTesting } from '../../../../shared/testing/provide-translate-testing';

describe('TasksSectionComponent', () => {
  let component: TasksSectionComponent;
  let fixture: ComponentFixture<TasksSectionComponent>;
  let storeSpy: jasmine.SpyObj<{
    todayTasks: ReturnType<typeof signal<never[]>>;
    selectedDate: ReturnType<typeof signal<Date>>;
    isLoading: ReturnType<typeof signal<boolean>>;
    silentRefresh: jasmine.Spy;
    preserveDisplayOrder: jasmine.Spy;
    toggleTaskCompletion: jasmine.Spy;
    setEditingTask: jasmine.Spy;
  }>;
  let modalCtrlSpy: jasmine.SpyObj<ModalController>;

  const selectedDate = new Date('2026-06-11');

  function makeModalMock(role: string): jasmine.SpyObj<HTMLIonModalElement> {
    const modalMock = jasmine.createSpyObj<HTMLIonModalElement>('HTMLIonModalElement', [
      'present',
      'onWillDismiss',
    ]);
    modalMock.present.and.returnValue(Promise.resolve());
    modalMock.onWillDismiss.and.returnValue(Promise.resolve({ role, data: undefined }));
    return modalMock;
  }

  beforeEach(async () => {
    storeSpy = {
      todayTasks: signal([]),
      selectedDate: signal(selectedDate),
      isLoading: signal(false),
      silentRefresh: jasmine.createSpy('silentRefresh').and.returnValue(Promise.resolve()),
      preserveDisplayOrder: jasmine.createSpy('preserveDisplayOrder'),
      toggleTaskCompletion: jasmine.createSpy('toggleTaskCompletion').and.returnValue(Promise.resolve()),
      setEditingTask: jasmine.createSpy('setEditingTask'),
    } as unknown as typeof storeSpy;

    modalCtrlSpy = jasmine.createSpyObj('ModalController', ['create']);

    await TestBed.configureTestingModule({
      imports: [TasksSectionComponent],
      providers: [
        { provide: TasksStore, useValue: storeSpy },
        { provide: ModalController, useValue: modalCtrlSpy },
        provideTranslateTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TasksSectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // 12. "Add task" button click calls openCreateSheet() — modal.create called with CreateTaskSheetComponent
  it('opens the create task sheet modal when Add task is clicked', fakeAsync(() => {
    const modalMock = makeModalMock('backdrop');
    modalCtrlSpy.create.and.returnValue(Promise.resolve(modalMock));

    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('.add-task-btn');
    btn.click();
    tick();

    expect(modalCtrlSpy.create).toHaveBeenCalledWith(
      jasmine.objectContaining({ component: CreateTaskSheetComponent })
    );
  }));

  // 13. After modal dismisses with role 'confirm', calls store.silentRefresh(selectedDate)
  it('reloads tasks after modal dismisses with confirm role', fakeAsync(() => {
    const modalMock = makeModalMock('confirm');
    modalCtrlSpy.create.and.returnValue(Promise.resolve(modalMock));

    component.openSheet();
    tick();

    expect(storeSpy.silentRefresh).toHaveBeenCalledWith(selectedDate);
  }));

  // 14. After modal dismisses with any role, clears the editing task and reloads
  it('clears the editing task and reloads after modal dismisses with non-confirm role', fakeAsync(() => {
    const modalMock = makeModalMock('backdrop');
    modalCtrlSpy.create.and.returnValue(Promise.resolve(modalMock));

    component.openSheet();
    tick();

    expect(storeSpy.setEditingTask).toHaveBeenCalledWith(null);
    expect(storeSpy.silentRefresh).toHaveBeenCalledWith(selectedDate);
  }));
});
