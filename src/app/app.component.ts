import { Component, inject, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { AuthStore } from './store/auth.store';
import { DeepLinkService } from './core/services/deep-link/deep-link.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit {
  private authStore = inject(AuthStore);
  private deepLinkService = inject(DeepLinkService);

  async ngOnInit(): Promise<void> {
    this.deepLinkService.init();
    await this.authStore.loadSession();
  }
}
