import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { IEvenement, IEvenementSaisie } from '../model/IEvenement';
import { API_URL } from './auth-service';


// Service d'accès à l'API des évènements (backend Express-API-REST-Evenements).
//
// Chaque méthode renvoie un Observable : la requête HTTP n'est envoyée QU'AU MOMENT
// où l'on s'abonne (subscribe, pipe async, toSignal...). Sans abonnement, rien ne part.
//
// Convention du projet : le suffixe `$` signale une méthode qui renvoie un Observable.
//
// Authentification : les routes PUT et DELETE exigent un token JWT (dans la version
// actuelle du backend, POST /evenements est publique).
// Ce service n'a RIEN à faire pour ça : l'intercepteur `authInterceptor` ajoute l'en-tête
// `Authorization: Bearer <token>` à toute requête qui commence par API_URL.
// Il faut donc être connecté (AuthService.login$) avant de modifier / supprimer,
// sinon le serveur répond 401.
@Service()
export class EvenementService {

    private http = inject(HttpClient);

    // On réutilise API_URL (défini dans auth-service) : c'est cette même constante que
    // l'intercepteur compare pour décider d'ajouter le token. Une URL écrite « en dur »
    // différemment (ex. 127.0.0.1) ne recevrait pas le token.
    private readonly apiUrl = `${API_URL}/evenements`;

    // ---------------------------------------------------------------- Lecture (publique)

    // GET /evenements
    getAllEvenements$(): Observable<IEvenement[]> {
        return this.http.get<IEvenement[]>(this.apiUrl);
    }

    // GET /evenements/:id (erreur 404 si l'id n'existe pas)
    getEvenementById$(id: string): Observable<IEvenement> {
        return this.http.get<IEvenement>(`${this.apiUrl}/${encodeURIComponent(id)}`);
    }

    // GET /evenements/titre/:titre (erreur 404 si le titre n'existe pas)
    // encodeURIComponent transforme les caractères spéciaux pour l'URL :
    // "Meetup Node.js" -> "Meetup%20Node.js", "é" -> "%C3%A9", "/" -> "%2F"...
    getEvenementByTitre$(titre: string): Observable<IEvenement> {
        return this.http.get<IEvenement>(`${this.apiUrl}/titre/${encodeURIComponent(titre)}`);
    }

    // GET /evenements/organisateurs : liste des e-mails d'organisateurs, sans doublon
    getOrganisateurs$(): Observable<string[]> {
        return this.http.get<string[]>(`${this.apiUrl}/organisateurs`);
    }

    // GET /evenements/organisateur/:email : tableau vide si l'organisateur n'a aucun évènement
    getEvenementsByOrganisateur$(email: string): Observable<IEvenement[]> {
        return this.http.get<IEvenement[]>(`${this.apiUrl}/organisateur/${encodeURIComponent(email)}`);
    }

    // GET /evenements/exists/:titre -> true / false
    // Idéal pour un validateur ASYNCHRONE de formulaire (« ce titre est déjà pris »).
    evenementExists$(titre: string): Observable<boolean> {
        return this.http.get<boolean>(`${this.apiUrl}/exists/${encodeURIComponent(titre)}`);
    }

    // GET /evenements/count/total
    countEvenements$(): Observable<number> {
        return this.http.get<number>(`${this.apiUrl}/count/total`);
    }

    // ---------------------------------------------------------------- Écriture (token requis)

    // POST /evenements -> renvoie l'évènement créé, AVEC son id généré par le serveur.
    // Erreurs possibles : 400 (données invalides), 401 (non connecté), 409 (titre déjà pris).
    createEvenement$(evenement: IEvenementSaisie): Observable<IEvenement> {
        return this.http.post<IEvenement>(this.apiUrl, evenement);
    }

    // PUT /evenements/:id -> remplace entièrement l'évènement (les 3 champs sont obligatoires).
    // Erreurs possibles : 400, 401, 404 (id inconnu), 409 (titre pris par un autre évènement).
    updateEvenement$(id: string, evenement: IEvenementSaisie): Observable<IEvenement> {
        return this.http.put<IEvenement>(`${this.apiUrl}/${encodeURIComponent(id)}`, evenement);
    }

    // DELETE /evenements/:id
    deleteEvenementById$(id: string): Observable<{ message: string }> {
        return this.http.delete<{ message: string }>(`${this.apiUrl}/${encodeURIComponent(id)}`);
    }

    // DELETE /evenements/titre/:titre
    deleteEvenementByTitre$(titre: string): Observable<{ message: string }> {
        return this.http.delete<{ message: string }>(`${this.apiUrl}/titre/${encodeURIComponent(titre)}`);
    }
}
