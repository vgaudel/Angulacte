import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { providePrimeNG } from 'primeng/config';
import { Register } from './register';
import { API_URL, AuthService } from '../../services/auth-service';
import { fauxToken } from '../../testing/faux-token';

@Component({ template: '' })
class PageVide {}

describe('Register', () => {
  let harness: RouterTestingHarness;
  let component: Register;
  let httpMock: HttpTestingController;

  // Mêmes outils que dans login.spec.ts.
  function saisir(id: string, valeur: string) {
    const input = harness.routeNativeElement!.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valeur;
    input.dispatchEvent(new Event('input'));
  }

  function soumettre() {
    harness.routeNativeElement!.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  async function attendre() {
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
  }

  function remplir(username: string, password: string, confirmation: string) {
    saisir('username', username);
    saisir('password', password);
    saisir('confirmation', confirmation);
  }

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'register', component: Register },
          { path: '**', component: PageVide },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        providePrimeNG(),
      ],
    });
    harness = await RouterTestingHarness.create();
    component = await harness.navigateByUrl('/register', Register);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('applique les règles du schéma (longueurs minimales)', () => {
    remplir('al', 'court', 'court');

    expect(component.registerForm.username().errors().map((e) => e.kind)).toEqual(['minLength']);
    expect(component.registerForm.password().errors().map((e) => e.kind)).toEqual(['minLength']);
  });

  it('refuse deux mots de passe différents (validation croisée)', async () => {
    remplir('alice', 'motdepasse', 'autrechose');

    soumettre();
    await attendre();

    httpMock.expectNone(`${API_URL}/auth/register`);
    expect(component.registerForm.confirmation().errors().map((e) => e.kind)).toEqual(['confirmationDifferente']);

    // La règle est réévaluée quand L'AUTRE champ change.
    saisir('password', 'autrechose');
    expect(component.registerForm.confirmation().errors()).toEqual([]);
  });

  it("crée le compte, puis connecte l'utilisateur", async () => {
    remplir(' alice ', 'motdepasse', 'motdepasse');

    soumettre();

    // 1) Inscription : la confirmation n'est PAS envoyée au serveur.
    const inscription = httpMock.expectOne(`${API_URL}/auth/register`);
    expect(inscription.request.body).toEqual({ username: 'alice', password: 'motdepasse' });
    inscription.flush({ id: '7', username: 'alice', role: 'user' }, { status: 201, statusText: 'Created' });
    await attendre();

    // 2) Connexion automatique avec les mêmes identifiants.
    httpMock
      .expectOne(`${API_URL}/auth/login`)
      .flush({ token: fauxToken('alice'), user: { id: '7', username: 'alice', role: 'user' } });
    await attendre();

    expect(TestBed.inject(AuthService).currentUser()?.username).toBe('alice');
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('affiche sous le champ « nom » le refus du serveur (409)', async () => {
    remplir('admin', 'motdepasse', 'motdepasse');

    soumettre();
    httpMock
      .expectOne(`${API_URL}/auth/register`)
      .flush({ message: "Ce nom d'utilisateur est déjà utilisé" }, { status: 409, statusText: 'Conflict' });
    await attendre();

    // Grâce à fieldTree, l'erreur est rattachée au champ username...
    expect(component.registerForm.username().errors().map((e) => e.kind)).toEqual(['nomDejaPris']);
    expect(harness.routeNativeElement!.textContent).toContain("Ce nom d'utilisateur est déjà utilisé");

    // ... et disparaît dès que l'on modifie ce champ.
    saisir('username', 'admin2');
    expect(component.registerForm.username().errors()).toEqual([]);
  });
});
