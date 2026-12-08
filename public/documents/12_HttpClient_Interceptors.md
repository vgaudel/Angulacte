# HttpClient et les Interceptors en Angular

> **Prérequis** : Angular 22, composants standalone, `inject()`, notions de base sur les Observables (RxJS).
> **Objectif** : Savoir configurer `HttpClient`, effectuer des requêtes vers une API REST, et centraliser des comportements transverses (authentification, gestion d'erreurs) grâce aux **interceptors fonctionnels**.
> **Application concrète** : l'intercepteur d'authentification de ce projet est décrit en détail dans [13_Authentification_JWT.md](13_Authentification_JWT.md).

---

## 1. À quoi sert HttpClient ?

Une application front a besoin de **dialoguer avec un serveur** : récupérer des évènements, envoyer un formulaire, se connecter... `HttpClient` est le service d'Angular dédié à ces échanges HTTP. Il apporte :

- Une API simple : `get`, `post`, `put`, `delete`, `patch`.
- Le **typage** des réponses (`get<IEvenement[]>(...)`).
- La gestion des **Observables** (annulation, retry, transformation).
- Un système d'**interceptors** pour factoriser la logique commune.

---

## 2. Configuration (approche standalone)

Pas de `HttpClientModule` : on **fournit** `HttpClient` dans la configuration de l'application. C'est aussi ici qu'on enregistre les interceptors.

```typescript
// app.config.ts (angulacte)
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Les intercepteurs s'exécutent dans l'ordre du tableau.
    provideHttpClient(withInterceptors([authInterceptor])),
    providePrimeNG({ /* ... voir 16_PrimeNG.md */ }),
  ],
};
```

> **Piège classique** : sans `withInterceptors([...])`, l'intercepteur existe mais **n'est jamais appelé**. Aucune erreur, simplement aucun effet : le serveur répond `401 Token manquant`.

> Dans Angular 22, `HttpClient` peut être injecté même sans `provideHttpClient()` (il est fourni à la racine, comme un `@Service()`). Mais c'est `provideHttpClient(...)` qui permet de le **configurer**, notamment d'enregistrer les intercepteurs.

---

## 3. Effectuer des requêtes

On injecte `HttpClient` dans un **service**, puis on appelle la méthode correspondant au verbe HTTP. Extrait de `services/evenement-service.ts` :

```typescript
@Service()
export class EvenementService {

    private http = inject(HttpClient);

    // API_URL ('http://localhost:3001') est déclarée UNE fois, dans auth-service.ts.
    private readonly apiUrl = `${API_URL}/evenements`;

    // GET /evenements
    getAllEvenements$(): Observable<IEvenement[]> {
        return this.http.get<IEvenement[]>(this.apiUrl);
    }

    // POST /evenements -> renvoie l'évènement créé, AVEC son id généré par le serveur.
    createEvenement$(evenement: IEvenementSaisie): Observable<IEvenement> {
        return this.http.post<IEvenement>(this.apiUrl, evenement);
    }

    // DELETE /evenements/:id (token JWT exigé par le serveur)
    deleteEvenementById$(id: string): Observable<{ message: string }> {
        return this.http.delete<{ message: string }>(`${this.apiUrl}/${encodeURIComponent(id)}`);
    }
}
```

Trois conventions du projet :

- le suffixe **`$`** signale une méthode qui renvoie un Observable ;
- **`IEvenementSaisie`** (`Omit<IEvenement, 'id'>`) : on n'envoie jamais l'`id`, c'est le serveur qui le génère ;
- **`encodeURIComponent`** protège les valeurs placées dans l'URL (un titre contenant `/` ou des accents).

> **Important** : un Observable ne fait **rien** tant que personne ne s'y **abonne** (`.subscribe()`), ou tant qu'on ne le passe pas à un `| async` dans le template, ou à `toSignal()`.

```typescript
// components/evenement-table-primeng/evenement-table-primeng.ts
this.evenementService.getAllEvenements$().subscribe({
  next: (evenements) => {
    this.evenements.set(evenements);
    this.chargement.set(false);
  },
  error: (err: HttpErrorResponse) => {
    this.error.set(`Erreur du backend : ${err.message}`);
    this.chargement.set(false);
  },
});
```

> **Pourquoi pas de `unsubscribe()` ?** Une requête `HttpClient` émet **une** réponse, puis se termine (*complete*) : l'abonnement se ferme tout seul. Ce n'est pas le cas d'un flux infini comme `interval()` (voir [07_Cycle_De_Vie.md](07_Cycle_De_Vie.md)).

---

## 4. Passer des paramètres et des en-têtes

```typescript
import { HttpParams, HttpHeaders } from '@angular/common/http';

rechercher$(terme: string): Observable<IEvenement[]> {
  const params = new HttpParams().set('q', terme).set('limite', 20);
  const headers = new HttpHeaders().set('Accept', 'application/json');

  return this.http.get<IEvenement[]>(this.apiUrl, { params, headers });
}
// → GET http://localhost:3001/evenements?q=terme&limite=20
```

---

## 5. Les Interceptors : la logique transverse

Un **interceptor** est une fonction qui **s'intercale** entre votre appel et le serveur. Chaque requête (et chaque réponse) passe par lui. C'est l'endroit idéal pour tout ce qui doit s'appliquer **partout** :

- Ajouter un **token d'authentification**.
- Gérer les **erreurs** de façon centralisée (ex. `401`).
- **Journaliser** les requêtes.
- Afficher un **indicateur de chargement** global.

```
Composant → EvenementService → HttpClient → [Intercepteur 1] → [Intercepteur 2] → Serveur
                                               ↑ ajoute le token   ↑ log
```

**Sans** intercepteur, il faudrait écrire l'en-tête `Authorization` dans **chaque** méthode de **chaque** service (et en oublier). **Avec**, on l'écrit une fois, et les services restent inchangés.

### a) Intercepteur d'authentification (celui du projet)

Le squelette se génère avec `ng g interceptor interceptors/auth`. Version simplifiée de `interceptors/auth-interceptor.ts` (la version complète, qui gère aussi la réponse `401`, est expliquée dans [13_Authentification_JWT.md](13_Authentification_JWT.md)) :

```typescript
// interceptors/auth-interceptor.ts (simplifié)
export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(AuthService);
    const token = auth.getToken();

    // Pas de token, ou requête vers un autre serveur : on ne transmet surtout pas notre token à un tiers.
    if (!token || !req.url.startsWith(API_URL)) {
        return next(req);
    }

    // Une requête est IMMUABLE : on en fabrique une copie qui porte l'en-tête.
    const authReq = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
    return next(authReq);
};
```

Points clés :

- **`HttpRequest` est immuable** : on ne la modifie jamais, on utilise `req.clone({ ... })`.
- **`inject()` fonctionne** dans un intercepteur fonctionnel (il s'exécute dans un contexte d'injection).
- **`next(req)`** passe la main au maillon suivant ; il renvoie un Observable de la réponse.
- **Ne jamais envoyer le token à un domaine tiers** : on vérifie que l'URL commence par celle de notre API.

### b) Intercepteur de gestion d'erreurs

Pour réagir à la **réponse**, on agit sur l'Observable renvoyé par `next(...)` avec les opérateurs RxJS :

```typescript
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((erreur: HttpErrorResponse) => {
      if (erreur.status === 401) {
        // session expirée : déconnecter, rediriger...
      } else if (erreur.status >= 500) {
        // afficher un message « erreur serveur »
      }
      // On relance l'erreur pour que l'appelant (le .subscribe({ error })) puisse aussi la gérer.
      return throwError(() => erreur);
    }),
  );
};
```

Dans ce projet, la gestion du `401` (« token refusé : on se déconnecte et on retourne au login ») est directement intégrée à `authInterceptor`, car elle est indissociable de l'authentification.

### c) Ordre d'exécution

Les interceptors s'exécutent **dans l'ordre du tableau** pour la requête, et dans l'ordre **inverse** pour la réponse.

```typescript
provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))
//  requête :  auth → error → réseau
//  réponse :  réseau → error → auth
```

---

## 6. Alternative moderne : `httpResource` (signals)

Angular propose aussi une API **réactive** basée sur les signals pour **lire** des données, sans gérer manuellement l'abonnement.

```typescript
import { httpResource } from '@angular/common/http';

export class EvenementDetail {
  id = input.required<string>();
  // La requête se relance automatiquement si l'id (signal) change.
  evenement = httpResource<IEvenement>(() => `${API_URL}/evenements/${this.id()}`);
}
```

```html
@if (evenement.isLoading()) {
  <p>Chargement…</p>
} @else if (evenement.value(); as e) {
  <h2>{{ e.titre }}</h2>
}
```

Les requêtes passent aussi par les intercepteurs enregistrés.

---

## 7. Tester un intercepteur

On vérifie l'en-tête réellement envoyé avec `HttpTestingController`. Extrait de `interceptors/auth-interceptor.spec.ts` :

```typescript
const token = fauxToken();                          // src/app/testing/faux-token.ts
localStorage.setItem(TOKEN_STORAGE_KEY, token);     // un utilisateur « connecté »

TestBed.configureTestingModule({
  providers: [
    provideRouter([]),
    provideHttpClient(withInterceptors([authInterceptor])),   // comme dans app.config.ts
    provideHttpClientTesting(),                               // faux backend
  ],
});

http.delete(`${API_URL}/evenements/1`).subscribe();
const req = httpMock.expectOne(`${API_URL}/evenements/1`);
expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
req.flush(null, { status: 204, statusText: 'No Content' });
```

- `provideHttpClientTesting()` **remplace le réseau** : aucune requête ne part vraiment.
- `expectOne(url)` retrouve la requête envoyée (et échoue s'il n'y en a pas exactement une).
- `flush(corps, { status })` simule la réponse du serveur : `200`, `401`, `409`…

Le même fichier vérifie aussi qu'**aucun** en-tête n'est envoyé à un autre serveur, et qu'une réponse `401` déconnecte l'utilisateur.

---

## 8. Bonnes pratiques

- **Centraliser les appels HTTP dans des services**, jamais directement dans les composants.
- **Typer** les réponses (`get<IEvenement[]>`).
- **Ne jamais muter** une requête : utiliser `req.clone()`.
- **Un interceptor = une responsabilité**.
- **Ne jamais envoyer un token à un serveur tiers.**
- **Gérer les erreurs** au niveau global (interceptor) *et* localement si besoin (`subscribe({ error })`).

---

## 9. Récapitulatif

| Élément | Rôle |
|---------|------|
| `provideHttpClient()` | Active `HttpClient` dans l'app standalone |
| `withInterceptors([...])` | Enregistre les intercepteurs fonctionnels |
| `HttpClient` | Effectue les requêtes (`get`, `post`, ...) |
| `HttpInterceptorFn` | Logique transverse (auth, erreurs, logs) |
| `req.clone()` | Modifier une requête (immuable) |
| `catchError` + `throwError` | Réagir à une erreur puis la relancer |
| `HttpTestingController` | Tester les requêtes envoyées |

`HttpClient` gère la **communication**, les **interceptors** factorisent tout ce qui doit s'appliquer à **chaque** requête.

---

## 10. Exercices

1. **Journal des requêtes** : créez un `logInterceptor` (`ng g interceptor interceptors/log`) qui affiche dans la console la méthode, l'URL et la **durée** de chaque requête (`Date.now()` avant l'appel, opérateur `tap` ou `finalize` sur la réponse). Enregistrez-le **après** `authInterceptor` : l'en-tête `Authorization` est-il visible dans `req.headers` ? Et si vous l'enregistrez **avant** ?
2. **Erreur réseau** : sur `/evenementsprimeng`, arrêtez le backend puis rechargez la page. Quel est le `status` de l'`HttpErrorResponse` ? Affichez un message clair (« Le serveur est injoignable ») quand `status === 0`, comme le fait `login.ts`.
3. **Compter les évènements** : ajoutez au-dessus du tableau « N évènements », obtenu avec `EvenementService.countEvenements$()` converti en signal par `toSignal()`.
