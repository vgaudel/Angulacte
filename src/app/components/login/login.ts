import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '../../services/auth-service';
import { ICredentials } from '../../model/IAuth';

// ─────────────────────────────────────────────────────────────────────────────
// PAGE DE CONNEXION — formulaire « Signal Forms » (@angular/forms/signals)
// ─────────────────────────────────────────────────────────────────────────────
// Les 3 briques d'un Signal Form :
//   1. un MODÈLE : un simple signal contenant un objet JavaScript ;
//   2. un FORMULAIRE : form(modèle, schéma) — le schéma déclare les règles ;
//   3. la LIAISON dans le template : [formField] relie un <input> à un champ.
//
// La soumission est confiée à Angular : <form [formRoot]="loginForm"> intercepte
// l'évènement submit, marque tous les champs comme « touchés » (pour afficher
// les erreurs) et n'appelle notre action QUE si le formulaire est valide.
// ─────────────────────────────────────────────────────────────────────────────

@Component({
  imports: [
    FormField,        // directive [formField] : relie un <input> à un champ du formulaire
    FormRoot,         // directive [formRoot]  : gère la soumission du <form>
    RouterLink,
    InputTextModule,  // pInputText : style PrimeNG sur un <input> natif
    MessageModule,    // <p-message> : messages d'erreur
    ButtonModule,     // <p-button>
  ],
  selector: 'cam-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {

  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // ───────────────────────────────────────────────────────── 1) Le modèle
  // La SOURCE DE VÉRITÉ du formulaire : chaque frappe met à jour ce signal,
  // et toute modification du signal met à jour l'écran.
  identifiants = signal<ICredentials>({ username: '', password: '' });

  // Message affiché si le serveur ne répond pas (ce n'est l'erreur d'aucun champ).
  erreurServeur = signal('');

  // ──────────────────────────────────────── 2) Le formulaire et ses règles
  // form(modèle, schéma, options) renvoie un ARBRE DE CHAMPS :
  //   loginForm.username, loginForm.password... (un champ par propriété du modèle).
  // Le schéma reçoit `chemin`, qui désigne chaque champ pour y attacher des règles.
  loginForm = form(
    this.identifiants,
    (chemin) => {
      required(chemin.username, { message: "Le nom d'utilisateur est obligatoire." });
      required(chemin.password, { message: 'Le mot de passe est obligatoire.' });
    },
    {
      // Ce que fait la soumission. Appelée par [formRoot] SEULEMENT si le formulaire
      // est valide. Elle est asynchrone (elle renvoie une Promise) ; pendant son
      // exécution, loginForm().submitting() vaut true.
      submission: {
        action: async () => this.seConnecter(),
      },
    },
  );

  private async seConnecter() {
    this.erreurServeur.set('');
    const { username, password } = this.identifiants();

    try {
      // login$() renvoie un Observable ; firstValueFrom() le transforme en Promise,
      // que l'on peut attendre avec await (la requête part à ce moment-là).
      await firstValueFrom(this.auth.login$({ username: username.trim(), password }));
    } catch (erreur) {
      if (erreur instanceof HttpErrorResponse && erreur.status === 401) {
        // Une erreur RENVOYÉE par l'action est attachée au formulaire, comme une erreur
        // de validation : elle s'affiche via loginForm().errors(), et s'efface toute
        // seule dès que l'utilisateur modifie un champ.
        return { kind: 'identifiantsInvalides', message: 'Identifiants invalides.' };
      }
      // Autre problème (serveur arrêté, réseau...) : ce n'est pas la faute des
      // champs, on l'affiche à part. Sinon, un serveur éteint se confondrait avec
      // un mauvais mot de passe.
      this.erreurServeur.set('Le serveur est injoignable. Réessayez plus tard.');
      return undefined;
    }

    // Connexion réussie : on retourne sur la page demandée avant la redirection
    // (paramètre ?retour= ajouté par authGuard), ou à l'accueil.
    this.router.navigateByUrl(this.pageDeRetour());
    return undefined; // aucune erreur
  }

  private pageDeRetour(): string {
    const retour = this.route.snapshot.queryParamMap.get('retour');
    // Prudence : on n'accepte qu'un chemin INTERNE ("/...", mais pas "//site.com"),
    // pour qu'un lien piégé ne puisse pas nous envoyer sur un autre site.
    return retour && retour.startsWith('/') && !retour.startsWith('//') ? retour : '/';
  }
}
