import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from './auth-interceptor';
import { API_URL, AuthService, TOKEN_STORAGE_KEY } from '../services/auth-service';
import { fauxToken } from '../testing/faux-token';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  // Démarre le test avec (ou sans) utilisateur connecté. L'AuthService lit le
  // localStorage à sa création : le token doit donc y être AVANT le premier inject().
  function demarrer(token: string | null) {
    localStorage.clear();
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        // Comme dans app.config.ts : l'intercepteur est branché sur HttpClient.
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  }

  afterEach(() => httpMock.verify());

  it("n'ajoute aucun en-tête si personne n'est connecté", () => {
    demarrer(null);
    http.get(`${API_URL}/evenements`).subscribe();
    const req = httpMock.expectOne(`${API_URL}/evenements`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('ajoute « Authorization: Bearer <token> » aux requêtes vers notre API', () => {
    const token = fauxToken();
    demarrer(token);
    http.delete(`${API_URL}/evenements/1`).subscribe();
    const req = httpMock.expectOne(`${API_URL}/evenements/1`);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it("n'envoie JAMAIS le token à un autre serveur", () => {
    demarrer(fauxToken());
    http.get('https://exemple.com/donnees').subscribe();
    const req = httpMock.expectOne('https://exemple.com/donnees');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('sur une réponse 401 : déconnecte et renvoie vers /login', () => {
    demarrer(fauxToken());
    const router = TestBed.inject(Router);
    // On remplace router.navigate par un « espion » qui enregistre ses appels.
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    let erreurRecue = false;

    http.get(`${API_URL}/auth/me`).subscribe({ error: () => (erreurRecue = true) });
    httpMock
      .expectOne(`${API_URL}/auth/me`)
      .flush({ message: 'Token invalide ou expiré' }, { status: 401, statusText: 'Unauthorized' });

    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { retour: '/' } });
    expect(erreurRecue).toBe(true); // l'erreur est RELANCÉE vers le code appelant
  });
});
