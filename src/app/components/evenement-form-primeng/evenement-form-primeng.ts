import { Component, inject, output } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { FloatLabelModule } from 'primeng/floatlabel';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { MessageModule } from 'primeng/message';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { EvenementService } from '../../services/evenement-service';
import { titreEvenementUniqueAsyncValidator } from '../../validators/titre-evenement-unique-asyncvalidator';

 // ────────────────────────────────────────────────────────────────────────────
  // FormGroup : regroupe plusieurs FormControl sous un objet unique.
  // Chaque FormControl accepte : (valeurInitiale, validateurSync, validateurAsync)
  //
  // Validators disponibles (built-in) :
  //   Validators.required          → le champ ne doit pas être vide
  //   Validators.requiredTrue      → la valeur doit être true (case à cocher)
  //   Validators.minLength(n)      → longueur minimale de n caractères
  //   Validators.maxLength(n)      → longueur maximale de n caractères
  //   Validators.min(n)            → valeur numérique minimale
  //   Validators.max(n)            → valeur numérique maximale
  //   Validators.email             → format email valide
  //   Validators.pattern(regex)    → correspond à une expression régulière
  //   Validators.nullValidator     → ne fait rien (placeholder utile)
  //   Validators.compose([...])    → combine plusieurs validateurs (équivalent à un tableau)
  //   Validators.composeAsync([...]) → idem pour les validateurs asynchrones
  // ────────────────────────────────────────────────────────────────────────────


@Component({
  imports: [
    ReactiveFormsModule,
    InputTextModule,   // directive pInputText : stylise un <input> natif
    FloatLabelModule,  // <p-floatlabel> : libellé qui « flotte » au-dessus du champ
    IconFieldModule,   // <p-iconfield> + <p-inputicon> : icône dans le champ
    InputIconModule,
    MessageModule,     // <p-message> : message d'erreur sous le champ
    ButtonModule,      // <p-button>
    ToastModule,       // <p-toast> : zone où s'affichent les notifications
  ],
  // MessageService n'est PAS fourni globalement par PrimeNG : on le déclare ici.
  // Chaque instance du composant a ainsi son propre service… et son propre <p-toast>.
  providers: [MessageService],
  selector: 'app-evenement-form-primeng',
  styleUrl: './evenement-form-primeng.scss',
  templateUrl: './evenement-form-primeng.html',
})
export class EvenementFormPrimeng {

  // Notifications PrimeNG : on « pousse » des messages avec add(),
  // et le composant <p-toast> présent dans le template les affiche.
  private messageService = inject(MessageService);
  private evenementService = inject(EvenementService);

  // Évènement émis vers le parent après une création réussie.
  // Dans le template parent : <app-evenement-form-primeng (evenementAdded)="loadEvenements()"/>
  evenementAdded = output();

  // Le FormGroup vient d'Angular (@angular/forms), pas de PrimeNG :
  // il ne dépend pas de la librairie graphique utilisée dans le template.
  form = new FormGroup({

    // Titre : obligatoire, 3 caractères minimum, et UNIQUE (vérifié par le serveur).
    titre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3)],
      asyncValidators: [titreEvenementUniqueAsyncValidator(this.evenementService)],
    }),

    // Date : <input type="datetime-local"> produit le format attendu par le backend
    // ("AAAA-MM-JJTHH:mm"). PrimeNG propose aussi <p-datepicker>, mais sa valeur est
    // un objet Date qu'il faudrait convertir en texte avant l'envoi : on garde
    // l'input natif pour rester simple (voir l'exercice dans 16_PrimeNG.md).
    date: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),

    email_organisateur: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });

  // Petit utilitaire pour le template : un champ est-il en erreur ET déjà touché ?
  // PrimeNG ne décide pas QUAND afficher les erreurs : sans ce test, elles seraient
  // visibles dès l'ouverture de la page. On l'écrit donc nous-mêmes.
  estInvalide(nom: 'titre' | 'date' | 'email_organisateur'): boolean {
    const control = this.form.controls[nom];
    return control.invalid && (control.touched || control.dirty);
  }

  onSubmit(): void {
    if (this.form.invalid || this.form.pending) {
      return;
    }

    this.evenementService.createEvenement$(this.form.getRawValue()).subscribe({
      next: (evenementCree) => {
        // severity : 'success' | 'info' | 'warn' | 'error' | 'secondary' | 'contrast'
        // summary = titre en gras ; detail = texte ; life = durée d'affichage (ms)
        this.messageService.add({
          severity: 'success',
          summary: 'Évènement créé',
          detail: `"${evenementCree.titre}" (id ${evenementCree.id})`,
          life: 3000,
        });
        this.form.reset();
        this.evenementAdded.emit();
      },
      error: (err: HttpErrorResponse) => {
        // err.error = le CORPS de la réponse ({ message: "..." }) ; err.message = message technique.
        this.messageService.add({
          severity: 'error',
          summary: 'Création impossible',
          detail: err.error?.message ?? err.message,
          life: 4000,
        });
      },
    });
  }
}
