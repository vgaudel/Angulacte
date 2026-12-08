import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { providePrimeNG } from 'primeng/config';
import { Login } from './login';
import { API_URL } from '../../services/auth-service';
import { fauxToken } from '../../testing/faux-token';

// Page affichée après la connexion (son contenu ne nous intéresse pas).
@Component({ template: '' })
class PageVide {}

describe('Login', () => {
  // RouterTestingHarness affiche le composant VIA LE ROUTEUR : on peut ainsi tester
  // le paramètre ?retour= et la redirection après connexion.
  let harness: RouterTestingHarness;
  let component: Login;
  let httpMock: HttpTestingController;
  let router: Router;

  // Simule la saisie de l'utilisateur dans un <input>.
  function saisir(id: string, valeur: string) {
    const input = harness.routeNativeElement!.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valeur;
    input.dispatchEvent(new Event('input')); // [formField] écoute cet évènement
  }

  // Simule un clic sur « Se connecter » : le <form> émet l'évènement submit.
  function soumettre() {
    harness.routeNativeElement!.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  // Laisse se terminer le code asynchrone (await de l'action, navigation...).
  async function attendre() {
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
  }

  async function ouvrir(url: string) {
    component = await harness.navigateByUrl(url, Login);
  }

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: Login },
          { path: '**', component: PageVide },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        providePrimeNG(),
      ],
    });
    harness = await RouterTestingHarness.create();
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => httpMock.verify());

  it('should create', async () => {
    await ouvrir('/login');
    expect(component).toBeTruthy();
  });

  it("ne contacte pas le serveur si un champ est vide, et affiche l'erreur", async () => {
    await ouvrir('/login');

    soumettre();
    await attendre();

    httpMock.expectNone(`${API_URL}/auth/login`);
    // submit() a marqué les champs comme « touchés » : les erreurs sont visibles.
    expect(component.loginForm.username().touched()).toBe(true);
    expect(harness.routeNativeElement!.textContent).toContain("Le nom d'utilisateur est obligatoire.");
  });

  it('se connecte puis revient sur la page demandée (?retour=)', async () => {
    await ouvrir('/login?retour=/evenementsprimeng');
    saisir('username', '  admin  ');
    saisir('password', 'admin123');

    soumettre();

    const req = httpMock.expectOne(`${API_URL}/auth/login`);
    expect(req.request.body).toEqual({ username: 'admin', password: 'admin123' }); // nom « trimé »
    req.flush({ token: fauxToken('admin', 'admin'), user: { id: '1', username: 'admin', role: 'admin' } });
    await attendre();

    expect(router.url).toBe('/evenementsprimeng');
  });

  it("refuse une adresse de retour vers un autre site", async () => {
    await ouvrir('/login?retour=//site-pirate.com');
    saisir('username', 'admin');
    saisir('password', 'admin123');

    soumettre();
    httpMock.expectOne(`${API_URL}/auth/login`).flush({ token: fauxToken('admin'), user: {} });
    await attendre();

    expect(router.url).toBe('/');
  });

  it('affiche « Identifiants invalides. » si le serveur répond 401', async () => {
    await ouvrir('/login');
    saisir('username', 'admin');
    saisir('password', 'mauvais');

    soumettre();
    httpMock
      .expectOne(`${API_URL}/auth/login`)
      .flush({ message: 'Identifiants invalides' }, { status: 401, statusText: 'Unauthorized' });
    await attendre();

    // L'erreur renvoyée par l'action est attachée au formulaire...
    expect(component.loginForm().errors().map((erreur) => erreur.kind)).toEqual(['identifiantsInvalides']);
    expect(harness.routeNativeElement!.textContent).toContain('Identifiants invalides.');
    expect(router.url).toBe('/login');

    // ... et s'efface dès que l'utilisateur modifie le formulaire.
    saisir('password', 'admin123');
    expect(component.loginForm().errors()).toEqual([]);
  });

  it('distingue un serveur injoignable d\'un mauvais mot de passe', async () => {
    await ouvrir('/login');
    saisir('username', 'admin');
    saisir('password', 'admin123');

    soumettre();
    // status 0 : la requête n'a obtenu AUCUNE réponse (serveur arrêté, réseau coupé).
    httpMock.expectOne(`${API_URL}/auth/login`).error(new ProgressEvent('error'), { status: 0 });
    await attendre();

    expect(component.erreurServeur()).toBe('Le serveur est injoignable. Réessayez plus tard.');
    expect(component.loginForm().errors()).toEqual([]);
  });
});
