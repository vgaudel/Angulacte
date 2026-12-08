import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { providePrimeNG } from 'primeng/config';
import { HeaderV2 } from './header-v2';
import { API_URL, AuthService } from '../../services/auth-service';
import { fauxToken } from '../../testing/faux-token';

// Composant vide : une route de test a besoin d'un composant à afficher.
@Component({ template: '' })
class PageVide {}

describe('HeaderV2', () => {
  let component: HeaderV2;
  let fixture: ComponentFixture<HeaderV2>;
  let router: Router;

  beforeEach(async () => {
    // L'AuthService relit le token du localStorage à sa création : on part d'un état
    // « déconnecté », quels que soient les tests exécutés avant.
    localStorage.clear();

    // <p-menubar> appelle window.matchMedia('(max-width: 960px)') pour savoir s'il
    // doit passer en mode mobile. Les tests tournent dans jsdom, un « faux navigateur »
    // qui n'implémente pas matchMedia : on le remplace par une version minimale
    // qui répond toujours « non » (écran large).
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList;

    await TestBed.configureTestingModule({
      imports: [HeaderV2],
      providers: [
        // Le menu crée des liens routerLink : il faut fournir le Router,
        // sinon erreur NG0201 (No provider found for ActivatedRoute).
        provideRouter([
          { path: 'bindings', component: PageVide },
          { path: 'evenementsprimeng', component: PageVide },
        ]),
        // Configuration PrimeNG minimale (sans thème) pour les tests.
        providePrimeNG(),
        // L'AuthService utilise HttpClient : on remplace le vrai backend par un faux,
        // piloté par le HttpTestingController.
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderV2);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify(); // aucune requête oubliée
  });

  it('range les liens en 5 rubriques', () => {
    expect(component.menu().map((rubrique) => rubrique.label))
      .toEqual(['Les bases', 'Composants', 'Exercices', 'Évènements', 'Compte']);
  });

  it('met en gras la page courante et sa rubrique', async () => {
    await router.navigateByUrl('/evenementsprimeng');

    const evenements = component.menu()[3];
    const lienActif = evenements.items!.find((lien) => lien.routerLink === '/evenementsprimeng');
    const autreLien = evenements.items!.find((lien) => lien.routerLink === '/evenements');

    expect(evenements.labelStyle).toEqual({ 'font-weight': '700' });
    expect(lienActif!.labelStyle).toEqual({ 'font-weight': '700' });
    expect(autreLien!.labelStyle).toBeUndefined();
    // Les autres rubriques ne sont pas en gras.
    expect(component.menu()[0].labelStyle).toBeUndefined();
  });

  it("remplace « Compte » par le nom de l'utilisateur une fois connecté", () => {
    const compte = () => component.menu().at(-1)!;

    // Déconnecté : liens vers les pages de connexion et d'inscription.
    expect(compte().label).toBe('Compte');
    expect(compte().items!.map((lien) => lien.routerLink)).toEqual(['/login', '/register']);

    // Connexion : le faux backend répond avec un token.
    TestBed.inject(AuthService).login$({ username: 'alice', password: 'motdepasse' }).subscribe();
    TestBed.inject(HttpTestingController)
      .expectOne(`${API_URL}/auth/login`)
      .flush({ token: fauxToken('alice'), user: { id: '7', username: 'alice', role: 'user' } });

    // Le menu s'est recalculé TOUT SEUL (computed + signal du token).
    expect(compte().label).toBe('alice');
    const deconnexion = compte().items![0];
    expect(deconnexion.label).toBe('Se déconnecter');

    // Un clic sur « Se déconnecter » appelle la fonction `command` du MenuItem.
    deconnexion.command!({});
    expect(compte().label).toBe('Compte');
  });
});
