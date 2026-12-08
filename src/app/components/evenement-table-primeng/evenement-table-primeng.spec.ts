import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { providePrimeNG } from 'primeng/config';
import { EvenementTablePrimeng } from './evenement-table-primeng';
import { API_URL } from '../../services/auth-service';

describe('EvenementTablePrimeng', () => {
  let component: EvenementTablePrimeng;
  let fixture: ComponentFixture<EvenementTablePrimeng>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EvenementTablePrimeng],
      providers: [provideHttpClient(), provideHttpClientTesting(), providePrimeNG()],
    }).compileComponents();

    fixture = TestBed.createComponent(EvenementTablePrimeng);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges(); // déclenche ngOnInit -> loadEvenements()
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('charge les évènements au démarrage', () => {
    expect(component.chargement()).toBe(true);
    httpMock.expectOne(`${API_URL}/evenements`).flush([
      { id: '1', titre: 'Atelier', date: '2026-12-03T09:00', email_organisateur: 'a@b.fr' },
    ]);
    expect(component.evenements().length).toBe(1);
    expect(component.chargement()).toBe(false);
  });
});
