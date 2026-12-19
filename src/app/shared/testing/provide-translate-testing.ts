import { EnvironmentProviders, Provider } from '@angular/core';
import {
  provideTranslateLoader,
  provideTranslateService,
  TranslateLoader,
  TranslationObject,
} from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import en from '../../../assets/i18n/en.json';

/** Serves the real English file synchronously so specs fail when a translation key is missing. */
class StaticTranslateLoader extends TranslateLoader {
  override getTranslation(): Observable<TranslationObject> {
    return of(en);
  }
}

export function provideTranslateTesting(): (Provider | EnvironmentProviders)[] {
  return [
    provideTranslateService({
      loader: provideTranslateLoader(StaticTranslateLoader),
      lang: 'en',
      fallbackLang: 'en',
    }),
  ];
}
