import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EvenementTableBrut } from './evenement-table-brut';

describe('EvenementTableBrut', () => {
  let component: EvenementTableBrut;
  let fixture: ComponentFixture<EvenementTableBrut>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EvenementTableBrut],
    }).compileComponents();

    fixture = TestBed.createComponent(EvenementTableBrut);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
