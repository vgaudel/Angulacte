import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth-service';

// ─────────────────────────────────────────────────────────────────────────────
// GUARDS : « cet utilisateur peut-il ouvrir cette page ? »
// ─────────────────────────────────────────────────────────────────────────────
// Un guard fonctionnel est une simple fonction que le routeur exécute AVANT
// d'afficher une route. Elle renvoie :
//   - true     → la navigation continue ;
//   - un UrlTree → le routeur REDIRIGE vers cette autre adresse.
// On l'attache à une route dans app.routes.ts : canActivate: [authGuard].
//
// ⚠️ Un guard n'est PAS de la sécurité : il masque une page, mais le code Angular
// s'exécute chez l'utilisateur. La vraie protection est côté serveur
// (middleware authenticateJWT du backend), qui vérifie le token à chaque requête.
// ─────────────────────────────────────────────────────────────────────────────

// Réservé aux utilisateurs connectés.
export const authGuard: CanActivateFn = (route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (auth.isLoggedIn()) {
        return true;
    }

    // state.url = l'adresse que l'on essayait d'ouvrir (ex. "/evenementsprimeng").
    // On la transmet à la page de login (?retour=...) pour y revenir après connexion.
    return router.createUrlTree(['/login'], { queryParams: { retour: state.url } });
};

// Réservé aux visiteurs NON connectés (pages de connexion et d'inscription) :
// un utilisateur déjà connecté n'a rien à y faire, on le renvoie à l'accueil.
export const guestGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    return auth.isLoggedIn() ? router.createUrlTree(['/']) : true;
};
