import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { providePrimeNG } from 'primeng/config';
import { EvenementFormPrimeng } from './evenement-form-primeng';

describe('EvenementFormPrimeng', () => {
  let component: EvenementFormPrimeng;
  let fixture: ComponentFixture<EvenementFormPrimeng>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EvenementFormPrimeng],
      // providePrimeNG() : configuration PrimeNG minimale (sans thème) pour les tests.
      providers: [provideHttpClient(), provideHttpClientTesting(), providePrimeNG()],
    }).compileComponents();

    fixture = TestBed.createComponent(EvenementFormPrimeng);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it("n'affiche pas d'erreur tant que l'utilisateur n'a pas touché le champ", () => {
    expect(component.form.controls.titre.invalid).toBe(true);
    expect(component.estInvalide('titre')).toBe(false);
  });

  it('signale le champ invalide une fois touché', () => {
    component.form.controls.email_organisateur.setValue('pas-un-email');
    component.form.controls.email_organisateur.markAsTouched();
    expect(component.estInvalide('email_organisateur')).toBe(true);
  });
});
