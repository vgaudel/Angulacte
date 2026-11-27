import { Component, inject, signal, WritableSignal } from '@angular/core';
import { EvenementService } from '../../services/evenement-service';
import { IEvenement } from '../../model/IEvenement';
import { CommonModule } from '@angular/common';

@Component({
  imports: [CommonModule],
  selector: 'cam-evenement-table-brut',
  styleUrl: './evenement-table-brut.scss',
  templateUrl: './evenement-table-brut.html',
})
export class EvenementTableBrut {

  private evenementService = inject(EvenementService);
  mesEventTable: WritableSignal<IEvenement[]> = signal([]);

  constructor() {
    this.evenementService.getAllEvenements$().subscribe({
      next: (data) => { this.mesEventTable.set(data); },
      error: (err) => { console.log(err); },
      complete: () => {
        console.log("Attente terminée");
      }
    });
  }
}
