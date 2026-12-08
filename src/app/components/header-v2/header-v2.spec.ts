import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import { HeaderV2 } from './header-v2';

// Composant vide : une route de test a besoin d'un composant à afficher.
@Component({ template: '' })
class PageVide {}

describe('HeaderV2', () => {
  let component: HeaderV2;
  let fixture: ComponentFixture<HeaderV2>;
  let router: Router;

  beforeEach(async () => {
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

  it('range les liens en 4 rubriques', () => {
    expect(component.menu().map((rubrique) => rubrique.label))
      .toEqual(['Les bases', 'Composants', 'Exercices', 'Évènements']);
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
});
