# Authentification par token JWT dans Angular

> **Prérequis** : avoir lu [08_Guards.md](08_Guards.md), [12_HttpClient_Interceptors.md](12_HttpClient_Interceptors.md) et [09_Signal_Forms.md](09_Signal_Forms.md) (les pages de connexion et d'inscription sont des Signal Forms).
> **Côté serveur** : le backend `BackEnd/Express-API-REST-Evenements` gère déjà l'authentification. Son tutoriel, `TUTO_AUTHENTIFICATION_JWT.md`, explique ce qu'est un JWT et ce que fait le serveur. **Commencez par celui-ci.**
> **Objectif** : permettre à un utilisateur de **créer un compte**, de **se connecter** et de **se déconnecter** ; réserver les pages qui modifient les évènements aux utilisateurs connectés ; envoyer **automatiquement** le token au backend.

---

## Sommaire

1. [Le principe côté Angular](#1-le-principe-côté-angular)
2. [Vue d'ensemble des fichiers](#2-vue-densemble-des-fichiers)
3. [Étape 1 — Les modèles (`model/IAuth.ts`)](#3-étape-1--les-modèles-modeliauthts)
4. [Étape 2 — Le service (`services/auth-service.ts`)](#4-étape-2--le-service-servicesauth-servicets)
5. [Étape 3 — L'intercepteur (`interceptors/auth-interceptor.ts`)](#5-étape-3--lintercepteur-interceptorsauth-interceptorts)
6. [Étape 4 — Les guards (`guards/auth-guard.ts`)](#6-étape-4--les-guards-guardsauth-guardts)
7. [Étape 5 — Les pages de connexion et d'inscription](#7-étape-5--les-pages-de-connexion-et-dinscription)
8. [Étape 6 — Brancher dans `app.config.ts` et `app.routes.ts`](#8-étape-6--brancher-dans-appconfigts-et-approutests)
9. [Étape 7 — La rubrique « Compte » du menu](#9-étape-7--la-rubrique--compte--du-menu)
10. [Tester pas à pas](#10-tester-pas-à-pas)
11. [Les tests unitaires](#11-les-tests-unitaires)
12. [Erreurs fréquentes](#12-erreurs-fréquentes)
13. [Où stocker le token ? Limites et alternatives](#13-où-stocker-le-token--limites-et-alternatives)
14. [Pour aller plus loin](#14-pour-aller-plus-loin)

---

## 1. Le principe côté Angular

```mermaid
sequenceDiagram
    actor U as Utilisateur
    participant R as Routeur + authGuard
    participant L as Page Login
    participant A as AuthService
    participant I as authInterceptor
    participant API as Backend Express (port 3001)

    U->>R: ouvre /evenementsprimeng
    R->>A: isLoggedIn() ?
    A-->>R: false
    R-->>U: redirige vers /login?retour=/evenementsprimeng
    U->>L: saisit nom + mot de passe
    L->>A: login$()
    A->>API: POST /auth/login
    API-->>A: { token, user }
    A->>A: mémorise le token (signal + localStorage)
    L->>R: navigue vers /evenementsprimeng (retour)
    R->>A: isLoggedIn() ?
    A-->>R: true
    Note over U,API: Ensuite, chaque appel HttpClient vers l'API<br/>passe par l'intercepteur
    I->>API: DELETE /evenements/:id + Authorization: Bearer token
```

**Une responsabilité par fichier** :

| Pièce | Question à laquelle elle répond |
|---|---|
| **AuthService** | « Qui est connecté ? Quel est son token ? » (et : se connecter, créer un compte, se déconnecter) |
| **authInterceptor** | « Comment prouver mon identité à l'API ? » → ajoute `Authorization: Bearer ...` aux requêtes vers l'API |
| **authGuard** / **guestGuard** | « Cet utilisateur peut-il ouvrir cette page ? » |
| **Login** / **Register** | « Comment l'utilisateur saisit-il ses identifiants ? » |
| **HeaderV2** | « Que montrer dans le menu : *Se connecter* ou *Se déconnecter* ? » |

### Ce que le backend protège

| Requête | Token exigé ? |
|---|---|
| `GET /evenements/...` (lecture) | non |
| `POST /evenements` (création) | **non**, dans la version actuelle du backend |
| `PUT /evenements/:id`, `DELETE /evenements/...` | **oui** (middleware `authenticateJWT`) |
| `POST /auth/register`, `POST /auth/login` | non (évidemment) |
| `GET /auth/me` | **oui** |

### Ce que le front ne peut PAS faire

Le guard bloque l'**affichage** d'une page. Mais tout le code Angular est téléchargé dans le navigateur : un utilisateur peut le modifier, ou ignorer complètement Angular et appeler l'API avec `curl`. **La vraie sécurité est donc toujours côté serveur.** Le front améliore l'expérience, le back protège les données.

> **Exemple concret dans angulacte** : `/evenementformprimeng` est protégée par `authGuard`… mais `POST /evenements` est publique côté serveur. N'importe qui peut donc encore créer un évènement sans compte, avec `curl` ou le fichier `api-test.http` du backend. Seul le serveur pourrait l'empêcher (exercice du § 14).

---

## 2. Vue d'ensemble des fichiers

| Fichier | Rôle |
|---|---|
| `src/app/model/IAuth.ts` | types des données échangées avec `/auth` |
| `src/app/services/auth-service.ts` | `API_URL`, token, utilisateur courant, `login$` / `register$` / `logout` |
| `src/app/interceptors/auth-interceptor.ts` | ajoute le token aux requêtes, gère le `401` |
| `src/app/guards/auth-guard.ts` | `authGuard` (connecté) et `guestGuard` (non connecté) |
| `src/app/components/login/*` | page de connexion (Signal Forms) |
| `src/app/components/register/*` | page de création de compte (Signal Forms) |
| `src/app/app.config.ts` | enregistre l'intercepteur |
| `src/app/app.routes.ts` | routes `login` / `register` + `canActivate` |
| `src/app/components/header-v2/header-v2.ts` | rubrique « Compte » du menu |
| `src/app/services/evenement-service.ts` | **modifié** : utilise `API_URL` |
| `src/app/testing/faux-token.ts` | fabrique de faux tokens pour les tests |

Les squelettes se génèrent avec le CLI :

```powershell
ng g s services/auth-service
ng g interceptor interceptors/auth
ng g guard guards/auth            # choisir CanActivate
ng g c components/login
ng g c components/register
```

---

## 3. Étape 1 — Les modèles (`model/IAuth.ts`)

On décrit la forme **exacte** des données échangées avec l'API :

```typescript
export type Role = 'user' | 'admin';

// Utilisateur tel que le renvoie le serveur : jamais de mot de passe, ni de hash.
export interface IPublicUser { id: string; username: string; role: Role; }

// Corps de POST /auth/login ET de POST /auth/register.
export interface ICredentials { username: string; password: string; }

// Réponse de POST /auth/login.
export interface ILoginResponse { token: string; user: IPublicUser; }

// Contenu (« payload ») du token, lisible par le navigateur.
export interface IJwtPayload {
    sub: string;        // « subject » : l'id de l'utilisateur
    username: string;
    role: Role;
    iat: number;        // date d'émission    } en SECONDES depuis 1970
    exp: number;        // date d'expiration  }
}
```

Ces types doivent **correspondre** à ce que renvoie le backend (`{ token, user }`). Un décalage ici (`utilisateur` au lieu de `user`) donne des `undefined` difficiles à diagnostiquer.

---

## 4. Étape 2 — Le service (`services/auth-service.ts`)

C'est la **source de vérité** : tout le reste de l'application lui pose des questions.

### a) L'adresse de l'API

```typescript
export const API_URL = 'http://localhost:3001';
```

Exportée, elle est partagée par **tous** les services qui appellent le backend (`EvenementService` construit `${API_URL}/evenements`), et par l'intercepteur, qui s'en sert pour n'envoyer le token **qu'à** notre API.

### b) Le token est un signal

```typescript
private token = signal<string | null>(readStoredToken());
```

Le token est la **seule** donnée mémorisée. Tout le reste (l'utilisateur connecté, son rôle, la validité de la session) en est **déduit**.

### c) Persistance : `localStorage`

Sans persistance, un rechargement de page (F5) déconnecterait l'utilisateur, car la mémoire JavaScript est vidée. On enregistre donc le token dans `localStorage` à la connexion, on le supprime à la déconnexion, et on le relit au démarrage :

```typescript
export const TOKEN_STORAGE_KEY = 'auth.token';

// Seul endroit qui modifie le token : le signal ET le localStorage restent synchronisés.
private setToken(token: string | null): void {
    this.token.set(token);
    if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
}

// Au démarrage de l'application, on relit le token stocké... sauf s'il est périmé.
function readStoredToken(): string | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    return token && !isExpired(token) ? token : null;
}
```

### d) Lire un token : `decodePayload`

Un JWT, c'est `header.payload.signature`. Le payload est du **Base64URL** : le décoder suffit pour le lire. Le navigateur **ne peut pas** vérifier la signature (il n'a pas la clé secrète du serveur) : il lit, il ne contrôle pas.

```typescript
export function decodePayload(token: string | null): IJwtPayload | null {
    if (!token) {
        return null;
    }
    try {
        const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const octets = Uint8Array.from(atob(base64), (caractere) => caractere.charCodeAt(0));
        return JSON.parse(new TextDecoder().decode(octets)) as IJwtPayload;
    } catch {
        return null; // token malformé : on le considère comme absent
    }
}
```

Trois détails :

1. `Base64URL` remplace `+` et `/` par `-` et `_` : on les remet avant d'appeler `atob`.
2. `atob` renvoie des octets. Passer par `TextDecoder` permet de décoder correctement l'UTF-8 : un utilisateur nommé « Éloïse » s'afficherait mal sinon.
3. Si le token est malformé, `atob` ou `JSON.parse` lève une exception : on la rattrape et on renvoie `null`.

### e) L'expiration

Le payload contient `exp` en **secondes** ; `Date.now()` est en **millisecondes** :

```typescript
function isExpired(token: string): boolean {
    const payload = decodePayload(token);
    return !payload || payload.exp * 1000 <= Date.now();
}
```

> Ce contrôle côté client sert uniquement à **éviter d'envoyer pour rien** un token périmé et à rediriger vers le login. Le serveur re-vérifie de toute façon à chaque requête : il ne fait jamais confiance au client.

### f) Les méthodes exposées

```typescript
currentUser = computed<IPublicUser | null>(...)   // utilisateur déduit du token (survit au F5)
isLoggedIn(): boolean                             // token présent ET non expiré
isAdmin(): boolean                                // connecté ET rôle 'admin'
getToken(): string | null                         // pour l'intercepteur
login$(credentials): Observable<ILoginResponse>   // POST /auth/login, puis mémorise le token
register$(credentials): Observable<IPublicUser>   // POST /auth/register (pas de token renvoyé)
me$(): Observable<IPublicUser>                    // GET /auth/me (route protégée)
logout(): void                                    // efface le token
```

```typescript
login$(credentials: ICredentials): Observable<ILoginResponse> {
    return this.http
        .post<ILoginResponse>(`${API_URL}/auth/login`, credentials)
        .pipe(tap((reponse) => this.setToken(reponse.token)));
}
```

- **`login$` renvoie un Observable** : le service n'y fait que `tap(...)` pour mémoriser le token au passage. C'est **le composant** qui s'abonne et décide de la suite (rediriger, afficher une erreur).
- **`isLoggedIn()` est une méthode et non un `computed`**, parce qu'elle dépend aussi de l'heure (`Date.now()`), que les signals ne suivent pas. Elle lit néanmoins le signal `token()` : un template ou un `computed` qui l'appelle est donc bien recalculé à chaque connexion / déconnexion.
- **`currentUser` est un `computed`** déduit du token : pas de deuxième source de vérité à synchroniser, et l'utilisateur est connu dès le rechargement de la page.

---

## 5. Étape 3 — L'intercepteur (`interceptors/auth-interceptor.ts`)

```typescript
export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const token = auth.getToken();

    if (!token || !req.url.startsWith(API_URL)) {
        return next(req);                       // on ne touche à rien
    }

    const authReq = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

    return next(authReq).pipe(
        catchError((error: unknown) => {
            if (error instanceof HttpErrorResponse && error.status === 401) {
                auth.logout();
                router.navigate(['/login'], { queryParams: { retour: router.url } });
            }
            return throwError(() => error);
        }),
    );
};
```

Lecture ligne à ligne :

1. **Pas de token → on laisse passer** la requête telle quelle : requête de connexion, visiteur non connecté qui lit la liste des évènements…
2. **`!req.url.startsWith(API_URL)`** : on n'envoie le token **qu'à notre API**. Sans cette vérification, un appel `HttpClient` vers un site tiers lui transmettrait le token de l'utilisateur.
3. **`req.clone(...)`** : une requête est immuable, on en crée une copie portant l'en-tête.
4. **`catchError`** : si le serveur répond `401` alors qu'on avait envoyé un token (expiré, serveur redémarré avec une autre clé…), ce token est inutilisable : on déconnecte et on renvoie au login, en retenant la page courante. **`throwError`** relance l'erreur pour que le code appelant puisse aussi réagir (le tableau affiche alors son toast d'erreur).

> Une mauvaise saisie sur `/login` produit aussi un `401`… mais à ce moment-là, il n'y a **pas** de token : la requête est passée par le point 1, sans `catchError`. C'est la page de connexion qui affiche « Identifiants invalides. ».

`EvenementService` n'a pas été modifié pour envoyer le token : c'est tout l'intérêt de l'intercepteur. Il a seulement été aligné sur `API_URL`, que l'intercepteur compare à l'adresse de chaque requête. Une URL écrite autrement (`http://127.0.0.1:3001`) ne recevrait pas le token.

---

## 6. Étape 4 — Les guards (`guards/auth-guard.ts`)

```typescript
// Réservé aux utilisateurs connectés.
export const authGuard: CanActivateFn = (route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (auth.isLoggedIn()) {
        return true;
    }
    return router.createUrlTree(['/login'], { queryParams: { retour: state.url } });
};

// Réservé aux visiteurs NON connectés (pages de connexion et d'inscription).
export const guestGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    return auth.isLoggedIn() ? router.createUrlTree(['/']) : true;
};
```

- **Connecté** → `true`, la navigation continue.
- **Non connecté** → on renvoie un **`UrlTree`** : le routeur redirige vers `/login`.
- **`state.url`** est l'URL qu'on essayait d'atteindre (`/evenementsprimeng`). On la passe dans le paramètre `retour` pour y revenir après la connexion.
- **`guestGuard`** fait l'inverse : un utilisateur déjà connecté qui ouvre `/login` ou `/register` est renvoyé à l'accueil.

Détails et variantes (`canMatch`, rôle) dans [08_Guards.md](08_Guards.md).

---

## 7. Étape 5 — Les pages de connexion et d'inscription

Les deux pages sont des **Signal Forms** : leur fonctionnement est expliqué en détail dans [09_Signal_Forms.md](09_Signal_Forms.md). Voici ce qui concerne l'authentification.

### a) Connexion (`components/login/login.ts`)

```typescript
private async seConnecter() {
    this.erreurServeur.set('');
    const { username, password } = this.identifiants();

    try {
        await firstValueFrom(this.auth.login$({ username: username.trim(), password }));
    } catch (erreur) {
        if (erreur instanceof HttpErrorResponse && erreur.status === 401) {
            return { kind: 'identifiantsInvalides', message: 'Identifiants invalides.' };
        }
        this.erreurServeur.set('Le serveur est injoignable. Réessayez plus tard.');
        return undefined;
    }

    this.router.navigateByUrl(this.pageDeRetour());
    return undefined;
}

private pageDeRetour(): string {
    const retour = this.route.snapshot.queryParamMap.get('retour');
    return retour && retour.startsWith('/') && !retour.startsWith('//') ? retour : '/';
}
```

- **`trim()`** : le serveur supprime les espaces autour du nom ; on fait de même.
- **Deux messages d'erreur** : `401` = mauvais identifiants (erreur **du formulaire**, renvoyée par l'action) ; autre erreur (réseau, serveur arrêté) = message à part. Sinon, un serveur éteint se confondrait avec un mauvais mot de passe.
- **Retour à la page demandée** : on lit `?retour=`. On n'accepte qu'un **chemin interne** (`/...` mais pas `//...`) : une valeur contrôlée par un tiers (un lien piégé `…/login?retour=//site-pirate.com`) ne doit pas pouvoir nous envoyer ailleurs.
- Dans le template, `type="password"` et les attributs `autocomplete="username"` / `"current-password"` permettent au navigateur de proposer son gestionnaire de mots de passe.

### b) Inscription (`components/register/register.ts`)

Le formulaire a un champ de plus que ce qu'attend le serveur : la **confirmation** du mot de passe (validation croisée). Ses règles reprennent celles du backend : nom de 3 caractères minimum, mot de passe de 8 caractères minimum.

```typescript
private async creerCompte(formulaire: FieldTree<IInscription>) {
    this.erreurServeur.set('');
    // On retire la confirmation : le serveur n'attend que { username, password }.
    const identifiants = {
        username: this.inscription().username.trim(),
        password: this.inscription().password,
    };

    try {
        await firstValueFrom(this.auth.register$(identifiants));
    } catch (erreur) {
        if (erreur instanceof HttpErrorResponse && erreur.status === 409) {
            // Nom déjà pris : l'erreur est rattachée au champ username.
            return { kind: 'nomDejaPris', message: erreur.error?.message, fieldTree: formulaire.username };
        }
        if (erreur instanceof HttpErrorResponse && erreur.status === 400) {
            return { kind: 'refuseParLeServeur', message: erreur.error?.message };
        }
        this.erreurServeur.set('Le serveur est injoignable. Réessayez plus tard.');
        return undefined;
    }

    // Compte créé. Le serveur ne renvoie pas de token à l'inscription :
    // on enchaîne avec une connexion, pour ne pas faire tout ressaisir.
    try {
        await firstValueFrom(this.auth.login$(identifiants));
        this.router.navigateByUrl('/');
    } catch {
        this.router.navigate(['/login']); // compte créé, mais connexion à refaire
    }
    return undefined;
}
```

- **`erreur.error?.message`** : `erreur.error` est le **corps** de la réponse d'erreur. Le backend y place un message lisible, par exemple `{ message: "Ce nom d'utilisateur est déjà utilisé" }`.
- **`fieldTree: formulaire.username`** affiche ce message **sous le champ** concerné, qui disparaît dès que l'utilisateur modifie le nom.

---

## 8. Étape 6 — Brancher dans `app.config.ts` et `app.routes.ts`

### `app.config.ts` : enregistrer l'intercepteur

```typescript
provideHttpClient(withInterceptors([authInterceptor])),
```

**C'est l'étape qu'on oublie le plus souvent** : sans `withInterceptors`, l'intercepteur n'est jamais appelé, et le serveur répond `401 Token manquant (en-tête Authorization: Bearer <token>)`.

### `app.routes.ts` : les nouvelles routes et la protection

```typescript
import { authGuard, guestGuard } from './guards/auth-guard';

// Réservées aux utilisateurs connectés : on y ajoute et supprime des évènements.
{ path: 'evenementsprimeng', canActivate: [authGuard],
  loadComponent: () => import('./components/evenement-table-primeng/evenement-table-primeng')
                         .then(m => m.EvenementTablePrimeng) },
{ path: 'evenementformprimeng', canActivate: [authGuard],
  loadComponent: () => import('./components/evenement-form-primeng/evenement-form-primeng')
                         .then(m => m.EvenementFormPrimeng) },

// Réservées aux visiteurs non connectés.
{ path: 'login', canActivate: [guestGuard],
  loadComponent: () => import('./components/login/login').then(m => m.Login) },
{ path: 'register', canActivate: [guestGuard],
  loadComponent: () => import('./components/register/register').then(m => m.Register) },

{ path: '**', component: Signals },
```

- **Ordre des routes** : `login` et `register` doivent être déclarées **avant** la route `'**'`, qui capture tout ce qui n'a pas été reconnu plus haut.
- **`loadComponent`** : les pages de connexion ne sont téléchargées qu'à la première visite ([05_Routing.md](05_Routing.md), § 9).
- Pour protéger une autre page, il suffit d'ajouter `canActivate: [authGuard]` sur sa route.

---

## 9. Étape 7 — La rubrique « Compte » du menu

Le menu (`components/header-v2/header-v2.ts`) est un tableau de données transformé en `MenuItem[]` par un `computed()` (voir [16_PrimeNG.md](16_PrimeNG.md), partie 4). La rubrique « Compte » n'est pas fixe : elle dépend de la connexion. C'est donc elle aussi un `computed()`, qui lit l'`AuthService` :

```typescript
private auth = inject(AuthService);

private compte = computed<Rubrique>(() => {
  const utilisateur = this.auth.currentUser();

  if (this.auth.isLoggedIn() && utilisateur) {
    // Connecté : la rubrique porte le nom de l'utilisateur.
    return {
      label: utilisateur.username,
      icon: 'pi pi-user',
      liens: [{ label: 'Se déconnecter', icon: 'pi pi-sign-out', action: () => this.seDeconnecter() }],
    };
  }

  // Déconnecté : on propose de se connecter ou de créer un compte.
  return {
    label: 'Compte',
    icon: 'pi pi-user',
    liens: [
      { label: 'Se connecter', icon: 'pi pi-sign-in', route: '/login' },
      { label: 'Créer un compte', icon: 'pi pi-user-plus', route: '/register' },
    ],
  };
});

private seDeconnecter(): void {
  this.auth.logout();
  this.router.navigateByUrl('/');
}
```

Le `computed()` `menu` ajoute cette rubrique à la fin des autres (`[...this.rubriques, this.compte()]`). Un lien qui ne mène à **aucune page** (« Se déconnecter ») devient un `MenuItem` avec une propriété **`command`** : la fonction appelée au clic, à la place d'un `routerLink`.

Comme le token est un signal, **tout se met à jour seul** : à la connexion, « Compte » devient le nom de l'utilisateur ; à la déconnexion, il redevient « Compte ».

Après la déconnexion, on **quitte la page** : sinon l'utilisateur resterait sur `/evenementsprimeng` alors qu'il n'y a plus accès (le guard ne s'exécute qu'au moment d'une navigation).

---

## 10. Tester pas à pas

1. **Backend** : dans `BackEnd/Express-API-REST-Evenements`, créer le fichier `.env` à partir du modèle (`Copy-Item .env.example .env` sous PowerShell), y renseigner un `JWT_SECRET`, puis `npm run dev`. Le serveur écoute sur `http://localhost:3001`.
2. **Front** : dans `angularProject/angulacte`, `npm start` → `http://localhost:4200`.
3. **Scénario 1 : accès refusé.** Menu **Évènements > Evenements Table** sans être connecté → vous êtes redirigé vers `/login?retour=%2Fevenementsprimeng`.
4. **Scénario 2 : formulaire vide.** Cliquez sur « Se connecter » sans rien saisir : les deux champs passent en rouge avec leur message. Aucune requête n'est partie (onglet **Réseau** de F12).
5. **Scénario 3 : mauvais mot de passe.** `admin` / `mauvais` → « Identifiants invalides. »
6. **Scénario 4 : connexion.** `admin` / `admin123` → retour **automatique** sur `/evenementsprimeng`. Le menu affiche « admin » à la place de « Compte ».
7. **Scénario 5 : rechargement (F5).** Vous restez connecté.
8. **Scénario 6 : le token voyage.** Connecté, ouvrez F12 → **Réseau**, puis supprimez un évènement : la requête `DELETE` porte l'en-tête `Authorization: Bearer eyJ...`, et le serveur répond `200`.
9. **Scénario 7 : déconnexion.** Menu **admin > Se déconnecter** : retour à l'accueil, « Compte » réapparaît ; `/evenementsprimeng` redirige de nouveau vers `/login`.
10. **Scénario 8 : inscription.** Menu **Compte > Créer un compte**. Essayez `admin` : « Ce nom d'utilisateur est déjà utilisé » s'affiche sous le champ (réponse `409`). Choisissez un autre nom : le compte est créé, vous êtes connecté et renvoyé à l'accueil, le menu affiche votre nom.
11. **Scénario 9 : page de connexion en étant connecté.** Tapez `/login` dans la barre d'adresse : `guestGuard` vous renvoie à l'accueil.
12. **Scénario 10 : expiration.** Mettez `JWT_EXPIRES_IN=30s` dans le `.env` du backend, redémarrez-le, reconnectez-vous, attendez 30 secondes puis naviguez vers `/evenementsprimeng` : redirection vers le login.

> Les comptes créés sont stockés **en mémoire** par le backend : ils disparaissent à chaque redémarrage du serveur. Un token émis avant le redémarrage reste lisible par Angular, mais si le `JWT_SECRET` a changé, le serveur le refuse (`401`) et l'intercepteur vous déconnecte.

### Observer le stockage

F12 → **Application** → **Local Storage** → `http://localhost:4200` : la clé `auth.token` contient le JWT. Collez-le sur [jwt.io](https://jwt.io) pour lire son payload (`sub`, `username`, `role`, `iat`, `exp`). N'y collez jamais un vrai token de production.

---

## 11. Les tests unitaires

Lancer les tests : `ng test` (Vitest). Fichiers concernés :

| Fichier | Ce qu'il vérifie |
|---|---|
| `services/auth-service.spec.ts` | déconnecté au départ ; `login$` envoie les identifiants et mémorise le token (signal + `localStorage`) ; token relu au démarrage (F5) ; token expiré ignoré ; `logout` ; `register$` ne connecte pas |
| `guards/auth-guard.spec.ts` | `authGuard` : `true` si connecté, sinon redirection vers `/login?retour=...` ; `guestGuard` : l'inverse |
| `interceptors/auth-interceptor.spec.ts` | rien sans token ; en-tête ajouté vers l'API ; **rien vers un autre serveur** ; `401` → déconnexion + redirection, et erreur relancée |
| `components/login/login.spec.ts` | pas de requête si un champ est vide ; connexion puis retour sur la page demandée ; adresse de retour externe refusée ; `401` → « Identifiants invalides. », effacé à la modification ; serveur injoignable |
| `components/register/register.spec.ts` | longueurs minimales ; confirmation différente ; inscription puis connexion automatique ; `409` affiché sous le champ « nom » |
| `components/header-v2/header-v2.spec.ts` | la rubrique « Compte » devient le nom de l'utilisateur après connexion, et « Se déconnecter » fonctionne |

Techniques utilisées :

- **Un faux token** : `fauxToken()` (`src/app/testing/faux-token.ts`) fabrique `entete.payload.signature` avec un payload valide. Le client ne vérifiant pas la signature, c'est suffisant.
- **Simuler un utilisateur connecté** : placer ce token dans le `localStorage` **avant** le premier `inject(AuthService)`, puisque le service lit le `localStorage` à sa création. `localStorage.clear()` en début de test garantit un état propre.
- **`HttpTestingController`** : `expectOne(url)` retrouve la requête envoyée, `.flush(body, { status })` simule la réponse du serveur, `.error(...)` simule une panne réseau.
- **`TestBed.runInInjectionContext`** pour exécuter un guard fonctionnel (il appelle `inject()`).
- **`vi.spyOn(router, 'navigate')`** (Vitest) pour vérifier une redirection sans l'exécuter.
- **`RouterTestingHarness`** pour afficher une page via le routeur, avec ses query params (`/login?retour=...`).

---

## 12. Erreurs fréquentes

| Symptôme | Cause probable |
|---|---|
| Le token n'est jamais envoyé (`401 Token manquant`) | `withInterceptors([authInterceptor])` oublié dans `app.config.ts` ; ou l'URL de la requête ne commence pas par `API_URL`. |
| Redirigé vers le login alors qu'on vient de se connecter | `login$` n'a pas mémorisé le token : vérifier que la réponse du backend est bien `{ token, user }`. |
| Déconnecté à chaque F5 | le token n'est pas relu depuis `localStorage` au démarrage, ou il est expiré. |
| `/login` affiche la page Signals | la route `login` est placée **après** la route `'**'`. |
| `/login` renvoie à l'accueil | c'est voulu : vous êtes déjà connecté (`guestGuard`). |
| Erreur **CORS** dans la console | le backend doit appeler `app.use(cors())` avant ses routes. |
| « Le serveur est injoignable » | le backend n'est pas démarré, ou son port diffère de `API_URL` (3001). |
| `401` en boucle sur toutes les pages | le backend a redémarré avec un autre `JWT_SECRET` : déconnectez-vous puis reconnectez-vous. |
| Le nom affiché est vide après F5 | `currentUser` doit être déduit **du token** (`computed`), pas d'une variable remplie uniquement au login. |
| Le menu ne passe pas de « Compte » au nom de l'utilisateur | le `computed` doit lire un signal (ici via `isLoggedIn()` et `currentUser()`, qui lisent `token()`) ; une propriété ordinaire modifiée ne déclenche aucun recalcul. |
| Erreur de compilation **NG8022** sur `[invalid]` | `[formField]` transmet lui-même l'état à `pInputText` : voir [09_Signal_Forms.md](09_Signal_Forms.md), § 8. |

---

## 13. Où stocker le token ? Limites et alternatives

Ce projet utilise `localStorage` : c'est simple et pédagogique, mais il faut connaître les compromis.

| Stockage | Avantage | Risque |
|---|---|---|
| **`localStorage`** (choix du projet) | simple, survit au F5 et à la fermeture du navigateur | lisible par **n'importe quel script de la page** : une faille **XSS** (injection de script) permet de voler le token |
| **Mémoire seule** (un signal) | inaccessible après coup | perdu au F5 |
| **Cookie `HttpOnly` + `Secure` + `SameSite`** | **illisible par JavaScript**, protège contre le vol par XSS | nécessite que le serveur dépose le cookie, et une protection **CSRF** |

Atténuations avec `localStorage` : durée de vie du token **courte** (1 h ici), ne jamais injecter de HTML non maîtrisé (Angular échappe le contenu par défaut : ne contournez pas ses protections avec `bypassSecurityTrust...`), et utiliser **HTTPS** en production.

---

## 14. Pour aller plus loin

- **Protéger la création côté serveur** : ajoutez `authenticateJWT` sur `POST /evenements` dans `evenementsRouter.ts`. Le formulaire d'ajout continue de fonctionner (l'intercepteur envoie déjà le token), mais un `curl` sans token reçoit désormais `401`.
- **Afficher / masquer selon le rôle** : `auth.isAdmin()` dans un `@if`, ou dans le `computed` du menu. Ce n'est qu'un confort d'affichage : le backend ne vérifie pas encore le rôle, il faudrait lui ajouter un middleware qui lit `req.user.role`.
- **Guard par rôle** : un `estAdminGuard` qui utilise `auth.isAdmin()` (voir [08_Guards.md](08_Guards.md)).
- **Masquer les liens inaccessibles** : dans le menu, n'afficher « Evenements Table » et « Ajout Evenement » qu'aux utilisateurs connectés.
- **Vérifier la session au démarrage** : appeler `auth.me$()` au lancement de l'application. Si le serveur répond `401` (redémarré avec une autre clé), l'intercepteur déconnecte l'utilisateur tout de suite, plutôt qu'à sa première action.
- **Refresh token** : pour renouveler silencieusement une session sans redemander le mot de passe.
- **Variable d'environnement pour `API_URL`** (`environment.ts`) plutôt qu'une constante, afin de différencier développement et production (voir [10_mise_en_production.md](10_mise_en_production.md), § 9).
- **Lazy loading + `canMatch`** : empêcher même le téléchargement du code d'une page protégée.
