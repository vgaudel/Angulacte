import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageModule } from 'primeng/message';
import { ConfirmationService, MessageService } from 'primeng/api';
import { IEvenement } from '../../model/IEvenement';
import { EvenementService } from '../../services/evenement-service';
import { EvenementFormPrimeng } from '../evenement-form-primeng/evenement-form-primeng';

// ─────────────────────────────────────────────────────────────────────────────
// TABLEAU DES ÉVÈNEMENTS — version PrimeNG
// ─────────────────────────────────────────────────────────────────────────────
// Le composant :
//   - charge la liste au démarrage (ngOnInit) ;
//   - l'affiche triée et paginée ;
//   - supprime une ligne (DELETE, token requis) ;
//   - se recharge quand le formulaire enfant émet `evenementAdded`.
//
// Les briques PrimeNG utilisées :
//   ┌──────────────────────────────┬──────────────────────────────────────────┐
//   │ Besoin                       │ PrimeNG                                  │
//   ├──────────────────────────────┼──────────────────────────────────────────┤
//   │ Données du tableau           │ un simple tableau (ici un signal)        │
//   │ Tri par colonne              │ pSortableColumn dans le template         │
//   │ Pagination                   │ [paginator]="true" sur <p-table>         │
//   │ Confirmation avant suppr.    │ ConfirmationService + <p-confirmdialog>  │
//   │ Notification                 │ MessageService + <p-toast>               │
//   └──────────────────────────────┴──────────────────────────────────────────┘
// ─────────────────────────────────────────────────────────────────────────────

@Component({
  imports: [
    DatePipe,
    TableModule,
    ButtonModule,
    ToastModule,
    ConfirmDialogModule,
    MessageModule,
    EvenementFormPrimeng,
  ],
  // Les deux services PrimeNG sont fournis au niveau du composant.
  providers: [MessageService, ConfirmationService],
  selector: 'app-evenement-table-primeng',
  styleUrl: './evenement-table-primeng.scss',
  templateUrl: './evenement-table-primeng.html',
})
export class EvenementTablePrimeng implements OnInit {

  private evenementService = inject(EvenementService);
  private messageService = inject(MessageService);
  private confirmationService = inject(ConfirmationService);

  // <p-table> accepte directement un tableau : pas besoin de « DataSource ».
  // C'est lui qui trie et pagine les données qu'on lui donne.
  // On utilise un signal : le template se met à jour dès qu'on appelle set().
  evenements = signal<IEvenement[]>([]);

  // true pendant le chargement : <p-table [loading]> affiche alors un spinner.
  chargement = signal(false);

  // Message d'erreur affiché si le backend ne répond pas.
  error = signal('');

  ngOnInit(): void {
    this.loadEvenements();
  }

  // Remarque : ni ngAfterViewInit ni @ViewChild ne sont nécessaires :
  // le tri et la pagination sont configurés directement dans le template.

  loadEvenements(): void {
    this.chargement.set(true);
    this.evenementService.getAllEvenements$().subscribe({
      next: (evenements) => {
        this.evenements.set(evenements);
        this.error.set('');
        this.chargement.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(`Erreur du backend : ${err.message}`);
        this.chargement.set(false);
      },
    });
  }

  deleteEvenement(evenement: IEvenement): void {
    // Au lieu du confirm() bloquant du navigateur, on ouvre une boîte de dialogue
    // PrimeNG (affichée par <p-confirmdialog> dans le template).
    // Le code de suppression est passé dans la fonction `accept` : il ne s'exécute
    // QUE si l'utilisateur clique sur « Supprimer ».
    this.confirmationService.confirm({
      header: 'Confirmation',
      message: `Voulez-vous supprimer l'évènement "${evenement.titre}" ?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Supprimer',
      rejectLabel: 'Annuler',
      // Props transmises aux boutons (mêmes propriétés que <p-button>).
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', variant: 'outlined' },
      accept: () => this.supprimer(evenement),
    });
  }

  // La requête DELETE proprement dite (route protégée : l'intercepteur ajoute le token).
  private supprimer(evenement: IEvenement): void {
    this.evenementService.deleteEvenementById$(evenement.id).subscribe({
      next: (response) => {
        this.messageService.add({ severity: 'success', summary: 'Supprimé', detail: response.message, life: 3000 });
        this.loadEvenements();
      },
      error: (err: HttpErrorResponse) =>
        this.messageService.add({
          severity: 'error',
          summary: 'Suppression impossible',
          detail: err.error?.message ?? err.message,
          life: 4000,
        }),
    });
  }
}
