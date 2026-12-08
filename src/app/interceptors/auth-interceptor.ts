import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL, AuthService } from '../services/auth-service';

// ─────────────────────────────────────────────────────────────────────────────
// INTERCEPTEUR D'AUTHENTIFICATION
// ─────────────────────────────────────────────────────────────────────────────
// Chaque requête HttpClient de l'application passe par cette fonction avant de
// partir vers le réseau. Elle y ajoute l'en-tête attendu par le backend :
//     Authorization: Bearer <token>
// Résultat : AUCUN service (EvenementService...) n'a à se soucier du token.
//
// Elle n'est active que si elle est enregistrée dans app.config.ts :
//     provideHttpClient(withInterceptors([authInterceptor]))
// ─────────────────────────────────────────────────────────────────────────────

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    // inject() fonctionne ici : un intercepteur fonctionnel s'exécute dans un
    // contexte d'injection (pas de constructor dans une simple fonction).
    const auth = inject(AuthService);
    const router = inject(Router);
    const token = auth.getToken();

    // 1) Pas de token (visiteur non connecté, requête de login...) OU requête vers
    //    un autre serveur : on laisse passer la requête telle quelle.
    //    ⚠️ Ne JAMAIS envoyer notre token à un site tiers : d'où le test sur API_URL.
    if (!token || !req.url.startsWith(API_URL)) {
        return next(req);
    }

    // 2) Une requête est IMMUABLE : on en fabrique une copie qui porte l'en-tête.
    const authReq = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

    // 3) On envoie la copie, et on surveille la RÉPONSE.
    return next(authReq).pipe(
        catchError((error: unknown) => {
            // 401 alors qu'on a envoyé un token : il a été refusé (expiré, serveur
            // redémarré avec une autre clé...). Il est inutilisable : on se déconnecte et
            // on renvoie vers le login, en retenant la page courante pour y revenir.
            if (error instanceof HttpErrorResponse && error.status === 401) {
                auth.logout();
                router.navigate(['/login'], { queryParams: { retour: router.url } });
            }
            // On relance l'erreur : le code appelant (subscribe({ error })) la reçoit aussi.
            return throwError(() => error);
        }),
    );
};
