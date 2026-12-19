import { inject, Injectable } from '@angular/core';
import { AlertController } from '@ionic/angular';
import { TranslateService } from '@ngx-translate/core';
import { TasksStore } from '../../../store/tasks.store';

/** Deletes a task only after the user confirms. */
@Injectable({ providedIn: 'root' })
export class DeleteTaskService {
  private readonly alert = inject(AlertController);
  private readonly translate = inject(TranslateService);
  private readonly store = inject(TasksStore);

  async confirmAndDelete(id: string): Promise<boolean> {
    const alert = await this.alert.create({
      header: this.translate.instant('today.delete_task.title'),
      message: this.translate.instant('today.delete_task.message'),
      buttons: [
        { text: this.translate.instant('today.delete_task.cancel'), role: 'cancel' },
        { text: this.translate.instant('today.delete_task.confirm'), role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') return false;
    await this.store.deleteTask(id);
    return true;
  }
}
