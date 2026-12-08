import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';
import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // HttpClient + intercepteurs. Sans withInterceptors([...]), authInterceptor existerait
    // mais ne serait JAMAIS appelé (aucune erreur, simplement aucun token envoyé).
    provideHttpClient(withInterceptors([authInterceptor])),
    // Thème PrimeNG : un objet TypeScript injecté à l'exécution (pas de SCSS à compiler).
    // darkModeSelector : le mode sombre ne s'active QUE si un parent porte la classe
    // "app-dark", et non selon les préférences du système (le reste de l'appli est en clair).
    providePrimeNG({
      theme: { preset: Aura, options: { darkModeSelector: '.app-dark' } },
    }),
  ]
};
