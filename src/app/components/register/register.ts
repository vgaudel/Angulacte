import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { FieldTree, form, FormField, FormRoot, minLength, required, validate } from '@angular/forms/signals';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '../../services/auth-service';

// ─────────────────────────────────────────────────────────────────────────────
// PAGE DE CRÉATION DE COMPTE — formulaire « Signal Forms »
// ─────────────────────────────────────────────────────────────────────────────
// Même principe que la page de connexion (Login), avec deux notions en plus :
//   - une VALIDATION CROISÉE : la confirmation doit être égale au mot de passe ;
//   - une ERREUR SERVEUR rattachée à UN champ : si le nom est déjà pris (409),
//     le message s'affiche sous le champ « nom d'utilisateur ».
// Les règles reprennent celles du backend (POST /auth/register) : nom de
// 3 caractères minimum, mot de passe de 8 caractères minimum. Valider aussi côté
// client évite un aller-retour inutile... mais le serveur revérifie toujours.
// ─────────────────────────────────────────────────────────────────────────────

// Le modèle contient un champ de plus que ce qu'attend le serveur : la confirmation.
interface IInscription {
  username: string;
  password: string;
  confirmation: string;
}

@Component({
  imports: [FormField, FormRoot, RouterLink, InputTextModule, MessageModule, ButtonModule],
  selector: 'cam-register',
  styleUrl: './register.scss',
  templateUrl: './register.html',
})
export class Register {

  private auth = inject(AuthService);
  private router = inject(Router);

  // 1) Le modèle
  inscription = signal<IInscription>({ username: '', password: '', confirmation: '' });

  erreurServeur = signal('');

  // 2) Le formulaire : une règle = une ligne. Chaque validateur accepte { message }.
  registerForm = form(
    this.inscription,
    (chemin) => {
      required(chemin.username, { message: "Le nom d'utilisateur est obligatoire." });
      minLength(chemin.username, 3, { message: 'Au moins 3 caractères.' });

      required(chemin.password, { message: 'Le mot de passe est obligatoire.' });
      minLength(chemin.password, 8, { message: 'Au moins 8 caractères.' });

      required(chemin.confirmation, { message: 'Confirmez le mot de passe.' });
      // Validation CROISÉE avec validate() :
      //   value()                  → la valeur du champ validé (la confirmation) ;
      //   valueOf(chemin.password) → la valeur d'un AUTRE champ.
      // On renvoie une erreur { kind, message }, ou undefined si tout va bien.
      // La règle est réévaluée automatiquement quand L'UN OU L'AUTRE champ change.
      validate(chemin.confirmation, ({ value, valueOf }) =>
        value() !== valueOf(chemin.password)
          ? { kind: 'confirmationDifferente', message: 'Les mots de passe ne correspondent pas.' }
          : undefined,
      );
    },
    {
      // `formulaire` = l'arbre de champs soumis : il permet de désigner un champ précis.
      submission: { action: async (formulaire) => this.creerCompte(formulaire) },
    },
  );

  private async creerCompte(formulaire: FieldTree<IInscription>) {
    this.erreurServeur.set('');
    // On retire la confirmation : le serveur n'attend que { username, password }.
    // trim() : le serveur supprime les espaces autour du nom ; on fait de même ici
    // pour pouvoir se connecter ensuite avec exactement le même nom.
    const identifiants = {
      username: this.inscription().username.trim(),
      password: this.inscription().password,
    };

    try {
      await firstValueFrom(this.auth.register$(identifiants));
    } catch (erreur) {
      if (erreur instanceof HttpErrorResponse && erreur.status === 409) {
        // fieldTree : on RATTACHE l'erreur au champ username. Elle s'affiche donc sous
        // ce champ, et disparaît dès que l'utilisateur le modifie.
        return { kind: 'nomDejaPris', message: erreur.error?.message, fieldTree: formulaire.username };
      }
      if (erreur instanceof HttpErrorResponse && erreur.status === 400) {
        // Données refusées par le serveur : son message ({ message: "..." }) s'affiche
        // au niveau du formulaire entier.
        return { kind: 'refuseParLeServeur', message: erreur.error?.message };
      }
      this.erreurServeur.set('Le serveur est injoignable. Réessayez plus tard.');
      return undefined;
    }

    // Compte créé. Le serveur ne renvoie pas de token à l'inscription : on enchaîne
    // donc avec une connexion, pour que l'utilisateur n'ait pas à tout ressaisir.
    try {
      await firstValueFrom(this.auth.login$(identifiants));
      this.router.navigateByUrl('/');
    } catch {
      this.router.navigate(['/login']); // compte créé, mais connexion à refaire
    }
    return undefined;
  }
}
