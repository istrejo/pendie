import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonDatetime } from '@ionic/angular/standalone';
import { PopoverController } from '@ionic/angular';

@Component({
  selector: 'app-date-picker-modal',
  templateUrl: 'date-picker-modal.component.html',
  styleUrls: ['date-picker-modal.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonDatetime],
})
export class DatePickerModalComponent {
  initialDate = '';

  private popoverCtrl = inject(PopoverController);

  onDateChange(event: CustomEvent): void {
    const raw = event.detail.value as string;
    const datePart = raw.split('T')[0];
    const [year, month, day] = datePart.split('-').map(Number);
    this.popoverCtrl.dismiss(new Date(year, month - 1, day), 'confirm');
  }
}
