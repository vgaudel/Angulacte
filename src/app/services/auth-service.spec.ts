import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_URL, AuthService, TOKEN_STORAGE_KEY } from './auth-service';
import { fauxToken } from '../testing/faux-token';

describe('AuthService', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // Chaque test part d'un navigateur « vierge » : aucun token mémorisé.
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it("n'est connecté à personne au démarrage", () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.currentUser()).toBeNull();
    expect(auth.getToken()).toBeNull();
  });

  it('login$ envoie les identifiants puis mémorise le token', () => {
    const auth = TestBed.inject(AuthService);
    const token = fauxToken('admin', 'admin');

    auth.login$({ username: 'admin', password: 'admin123' }).subscribe();

    const req = httpMock.expectOne(`${API_URL}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'admin', password: 'admin123' });
    req.flush({ token, user: { id: '7', username: 'admin', role: 'admin' } });

    // L'utilisateur est DÉDUIT du token (computed).
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.isAdmin()).toBe(true);
    expect(auth.currentUser()?.username).toBe('admin');
    // Le token est aussi rangé dans le localStorage (pour survivre à un F5).
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe(token);
  });

  it('relit au démarrage un token encore valide (simulation d\'un F5)', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, fauxToken('alice'));

    const auth = TestBed.inject(AuthService); // le service est créé ICI : il lit le localStorage

    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.isAdmin()).toBe(false);
    expect(auth.currentUser()?.username).toBe('alice');
  });

  it('ignore un token expiré', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, fauxToken('alice', 'user', -60)); // expiré depuis 1 min

    const auth = TestBed.inject(AuthService);

    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.getToken()).toBeNull();
  });

  it('logout oublie le token (signal ET localStorage)', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, fauxToken('alice'));
    const auth = TestBed.inject(AuthService);

    auth.logout();

    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('register$ crée le compte SANS connecter l\'utilisateur', () => {
    const auth = TestBed.inject(AuthService);

    auth.register$({ username: 'bob', password: 'motdepasse' }).subscribe();
    httpMock
      .expectOne(`${API_URL}/auth/register`)
      .flush({ id: '8', username: 'bob', role: 'user' }, { status: 201, statusText: 'Created' });

    // Le backend ne renvoie pas de token à l'inscription.
    expect(auth.isLoggedIn()).toBe(false);
  });
});
