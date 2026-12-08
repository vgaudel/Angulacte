import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { catchError, map, Observable, of, switchMap, timer } from 'rxjs';
import { EvenementService } from '../services/evenement-service';

// ─────────────────────────────────────────────────────────────────────────────
// VALIDATEUR ASYNCHRONE : « ce titre d'évènement est-il déjà pris ? »
// ─────────────────────────────────────────────────────────────────────────────
// Même principe que nomProduitUniqueAsyncValidator :
//   - la réponse vient du SERVEUR (GET /evenements/exists/:titre) ;
//   - on renvoie un Observable qui émet :
//       null                  → titre libre (pas d'erreur)
//       { titreDejaPris: true } → erreur affichée dans le template
//   - pendant l'attente, le contrôle est dans l'état `pending`.
//
// Le validateur reçoit le service en PARAMÈTRE (il n'est pas un composant :
// il ne peut pas faire `inject()` lui-même à n'importe quel moment).
// ─────────────────────────────────────────────────────────────────────────────

export function titreEvenementUniqueAsyncValidator(
    evenementService: EvenementService
): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {

        const titre = (control.value ?? '').trim();

        // Champ vide : rien à vérifier côté serveur, `required` s'en charge.
        if (!titre) {
            return of(null);
        }

        // timer(400) = « anti-rebond » (debounce) : on attend 400 ms sans frappe.
        // Si l'utilisateur retape avant, Angular se désabonne de cet Observable
        // et en relance un nouveau : la requête précédente n'est jamais envoyée.
        return timer(400).pipe(
            switchMap(() => evenementService.evenementExists$(titre)),
            map((existeDeja) => (existeDeja ? { titreDejaPris: true } : null)),
            // Serveur injoignable : on ne bloque pas le formulaire pour autant.
            catchError(() => of(null))
        );
    };
}
