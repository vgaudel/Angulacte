import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProduitCard } from './produit-card';

describe('ProduitCard', () => {
  let component: ProduitCard;
  let fixture: ComponentFixture<ProduitCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProduitCard],
    }).compileComponents();

    fixture = TestBed.createComponent(ProduitCard);
    component = fixture.componentInstance;
    // produit est un input.required() : le parent DOIT le fournir. Dans un test, il n'y a
    // pas de parent, c'est donc le test qui le fournit, AVANT le premier affichage.
    fixture.componentRef.setInput('produit', {
      ref: 'A001', label: 'Clavier mécanique', prix: 69.99, categorie: 'Périphérique',
    });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
