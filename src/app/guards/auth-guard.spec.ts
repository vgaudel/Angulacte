import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard, guestGuard } from './auth-guard';
import { TOKEN_STORAGE_KEY } from '../services/auth-service';
import { fauxToken } from '../testing/faux-token';

describe('authGuard et guestGuard', () => {
  // Un guard fonctionnel utilise inject() : on l'exécute donc dans le contexte
  // d'injection de TestBed. Il ne lit que state.url : le reste peut rester vide.
  const executer = (guard: CanActivateFn, url: string) =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );

  // Transforme un UrlTree en texte, pour le comparer facilement.
  const enTexte = (resultat: unknown) => TestBed.inject(Router).serializeUrl(resultat as UrlTree);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  describe('déconnecté', () => {
    it('authGuard redirige vers /login en retenant la page demandée', () => {
      const resultat = executer(authGuard, '/evenementsprimeng');
      expect(enTexte(resultat)).toBe('/login?retour=%2Fevenementsprimeng');
    });

    it('guestGuard laisse passer (pages login / register)', () => {
      expect(executer(guestGuard, '/login')).toBe(true);
    });
  });

  describe('connecté', () => {
    // Un token valide dans le localStorage : l'AuthService, créé au premier inject(),
    // considère l'utilisateur comme connecté.
    beforeEach(() => localStorage.setItem(TOKEN_STORAGE_KEY, fauxToken()));

    it('authGuard laisse passer', () => {
      expect(executer(authGuard, '/evenementsprimeng')).toBe(true);
    });

    it("guestGuard renvoie à l'accueil", () => {
      expect(enTexte(executer(guestGuard, '/login'))).toBe('/');
    });
  });
});
