import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ICredentials, IJwtPayload, ILoginResponse, IPublicUser } from '../model/IAuth';

// ─────────────────────────────────────────────────────────────────────────────
// SERVICE D'AUTHENTIFICATION
// ─────────────────────────────────────────────────────────────────────────────
// C'est la SOURCE DE VÉRITÉ de la connexion : le header, les guards, l'intercepteur
// et les pages lui posent tous la même question, « qui est connecté ? ».
//
// Une seule donnée est mémorisée : le TOKEN JWT. Tout le reste (l'utilisateur
// connecté, son rôle, la validité de la session) en est DÉDUIT.
// ─────────────────────────────────────────────────────────────────────────────

// Adresse du backend, partagée par TOUS les services qui l'appellent.
// L'intercepteur s'en sert aussi pour n'envoyer le token QU'À notre API.
export const API_URL = 'http://localhost:3001';

// Clé sous laquelle le token est rangé dans le localStorage du navigateur
// (exportée pour les tests ; visible aussi dans les DevTools : onglet Application).
export const TOKEN_STORAGE_KEY = 'auth.token';

// Un JWT a la forme "header.payload.signature" ; le payload est du JSON encodé en
// Base64URL. Le décoder suffit pour le LIRE. Le navigateur ne peut pas vérifier la
// signature (il n'a pas la clé secrète du serveur) : il lit, il ne contrôle pas.
export function decodePayload(token: string | null): IJwtPayload | null {
    if (!token) {
        return null;
    }
    try {
        // Base64URL utilise "-" et "_" à la place de "+" et "/" : on les remet pour atob().
        const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        // atob() renvoie des octets ; TextDecoder les relit en UTF-8
        // (sans lui, un nom comme « Éloïse » serait mal décodé).
        const octets = Uint8Array.from(atob(base64), (caractere) => caractere.charCodeAt(0));
        return JSON.parse(new TextDecoder().decode(octets)) as IJwtPayload;
    } catch {
        return null; // token malformé : on le considère comme absent
    }
}

// exp est en SECONDES, Date.now() en MILLISECONDES : d'où le « * 1000 ».
function isExpired(token: string): boolean {
    const payload = decodePayload(token);
    return !payload || payload.exp * 1000 <= Date.now();
}

// Au démarrage de l'application, on relit le token stocké… sauf s'il est périmé.
function readStoredToken(): string | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    return token && !isExpired(token) ? token : null;
}

@Service()
export class AuthService {

    private http = inject(HttpClient);

    // Le token est un SIGNAL : tout ce qui le lit (template, computed) est rafraîchi
    // automatiquement à chaque connexion / déconnexion.
    private token = signal<string | null>(readStoredToken());

    // L'utilisateur connecté, DÉDUIT du token. Pas de seconde variable à tenir à jour :
    // il est disponible dès le rechargement de la page (F5), puisque le token est relu.
    currentUser = computed<IPublicUser | null>(() => {
        const payload = decodePayload(this.token());
        return payload ? { id: payload.sub, username: payload.username, role: payload.role } : null;
    });

    // Une MÉTHODE et non un computed : la réponse dépend aussi de l'heure (expiration),
    // que les signals ne surveillent pas. Elle lit néanmoins le signal token() :
    // un template qui l'appelle est donc bien rafraîchi à chaque connexion/déconnexion.
    isLoggedIn(): boolean {
        const token = this.token();
        return token !== null && !isExpired(token);
    }

    isAdmin(): boolean {
        return this.isLoggedIn() && this.currentUser()?.role === 'admin';
    }

    // Utilisé par l'intercepteur pour construire l'en-tête Authorization.
    getToken(): string | null {
        return this.isLoggedIn() ? this.token() : null;
    }

    // POST /auth/login → { token, user }.
    // Le service se contente de MÉMORISER le token au passage (opérateur tap) ;
    // c'est le composant qui s'abonne et décide de la suite (redirection, message...).
    login$(credentials: ICredentials): Observable<ILoginResponse> {
        return this.http
            .post<ILoginResponse>(`${API_URL}/auth/login`, credentials)
            .pipe(tap((reponse) => this.setToken(reponse.token)));
    }

    // POST /auth/register → l'utilisateur créé (sans token : il faut ensuite se connecter).
    // Erreurs possibles : 400 (données invalides), 409 (nom d'utilisateur déjà pris).
    register$(credentials: ICredentials): Observable<IPublicUser> {
        return this.http.post<IPublicUser>(`${API_URL}/auth/register`, credentials);
    }

    // GET /auth/me (route protégée) : utile pour vérifier que le token est accepté.
    me$(): Observable<IPublicUser> {
        return this.http.get<IPublicUser>(`${API_URL}/auth/me`);
    }

    logout(): void {
        this.setToken(null);
    }

    // Seul endroit qui modifie le token : le signal ET le localStorage restent synchronisés.
    // Sans localStorage, un simple F5 déconnecterait l'utilisateur (la mémoire JS est vidée).
    private setToken(token: string | null): void {
        this.token.set(token);
        if (token) {
            localStorage.setItem(TOKEN_STORAGE_KEY, token);
        } else {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
        }
    }
}
