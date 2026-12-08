# Le Routing en Angular

> **Prérequis** : Angular 22, composants standalone, `inject()`, notions de `signal()` et `input()`.
> **Objectif** : Comprendre comment Angular associe une **URL** à un **composant**, savoir déclarer des routes (simples, paramétrées, enfants, *lazy*), naviguer depuis un template ou depuis le code, et lire les paramètres de l'URL.
> **Pour aller plus loin** : la protection des routes est traitée dans [08_Guards.md](08_Guards.md), et mise en œuvre dans [13_Authentification_JWT.md](13_Authentification_JWT.md).

---

## 1. Pourquoi un routeur ?

Une application Angular est une **SPA** (*Single Page Application*) : le navigateur ne charge **qu'une seule page HTML** (`index.html`). Pourtant, l'utilisateur voit plusieurs « pages » (`/bindings`, `/evenements`, `/login`…), et les boutons *Précédent* / *Suivant* du navigateur fonctionnent.

C'est le travail du **routeur** :

1. il **observe l'URL** de la barre d'adresse ;
2. il cherche la **route** qui correspond dans une table de routage ;
3. il **affiche le composant** associé à un emplacement prévu dans la page ;
4. quand on clique sur un lien interne, il **change l'URL sans recharger** la page.

```
URL : http://localhost:4200/evenements
                            └───┬────┘
                 table de routage : 'evenements' → EvenementTableBrut
                                │
                 <router-outlet/> ← EvenementTableBrut s'affiche ici
```

> **Règle directrice** : l'URL est la **source de vérité** de « où suis-je dans l'application ». Tout ce qui doit survivre à un rafraîchissement ou être partageable par lien (page, id, filtre…) a sa place dans l'URL.

---

## 2. Mise en place : les 3 pièces du puzzle

### a) La table de routage : `app.routes.ts`

Un tableau d'objets `Route`. Chaque route associe un **chemin** (`path`, sans `/` initial) à un **composant**. Voici la table d'angulacte :

```typescript
// app.routes.ts
export const routes: Routes = [
    { path: '', redirectTo: 'textinterpolation', pathMatch: 'full' },
    { path: 'textinterpolation', component: TextInterpolation },
    { path: 'bindings', component: Bindings },
    { path: 'control-flow', component: ControlFlow },
    { path: 'exos-bindings', component: ExosBindings },
    { path: 'signals', component: Signals },
    { path: 'exos-signals', component: ExosSignals },
    { path: 'produit-list', component: ProduitList },
    { path: 'bureau-vote-list', component: BureauVoteList },
    { path: 'pipes', component: Pipes },
    { path: 'evenements', component: EvenementTableBrut },
    // Chargement différé (§ 9) + réservées aux utilisateurs connectés (§ 10.b)
    { path: 'evenementsprimeng', canActivate: [authGuard],
      loadComponent: () => import('./components/evenement-table-primeng/evenement-table-primeng')
                             .then(m => m.EvenementTablePrimeng) },
    { path: 'evenementformprimeng', canActivate: [authGuard],
      loadComponent: () => import('./components/evenement-form-primeng/evenement-form-primeng')
                             .then(m => m.EvenementFormPrimeng) },
    // Réservées aux visiteurs NON connectés
    { path: 'login', canActivate: [guestGuard],
      loadComponent: () => import('./components/login/login').then(m => m.Login) },
    { path: 'register', canActivate: [guestGuard],
      loadComponent: () => import('./components/register/register').then(m => m.Register) },
    { path: '**', component: Signals },
];
```

Les routes avec `component:` exigent un `import` du composant en haut du fichier (`import { Bindings } from './components/bindings/bindings';`). Celles avec `loadComponent:` n'en ont pas besoin : l'import est fait **dans** la fonction.

### b) L'enregistrement : `app.config.ts`

On **fournit** le routeur à l'application avec `provideRouter()` (pas de `RouterModule` en standalone).

```typescript
// app.config.ts (extrait)
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    // ... HttpClient, PrimeNG
  ],
};
```

### c) L'emplacement d'affichage : `<router-outlet/>`

Dans le template du composant racine, `<router-outlet/>` marque **où** le composant de la route active est inséré. Tout ce qui est autour (header, titre, footer) reste affiché en permanence.

```html
<!-- app.html -->
<cam-header-v2></cam-header-v2>
<h1>Bienvenue Schiltigheim</h1>
<hr>
<router-outlet/>   <!-- Bindings, EvenementTableBrut, Login... s'affichent ICI -->
<hr>
<cam-footer></cam-footer>
```

```typescript
// app.ts
@Component({
  imports: [RouterOutlet, HeaderV2, Footer],
  selector: 'cam-root',
  templateUrl: './app.html',
})
export class App {}
```

> **Piège classique** : oublier d'importer `RouterOutlet` dans le tableau `imports` du composant. Angular signale alors que `router-outlet` n'est pas un élément connu.

---

## 3. Les routes particulières

| Route | Rôle |
|-------|------|
| `{ path: '', redirectTo: 'textinterpolation', pathMatch: 'full' }` | **Redirection** de la racine `/` vers `/textinterpolation` |
| `{ path: '**', component: Signals }` | **Wildcard** : toute URL inconnue affiche la page Signals |

> angulacte n'a pas de page « 404 » : une adresse mal tapée (`/bindigns`) affiche la page Signals, sans message d'erreur. Dans une vraie application, on crée un composant `NotFound` (« Cette page n'existe pas ») pour la route `'**'` : c'est l'exercice 1 du § 13.

### `pathMatch: 'full'` : pourquoi est-ce obligatoire ici ?

Par défaut (`pathMatch: 'prefix'`), une route correspond si l'URL **commence par** son chemin. Or **toutes** les URL commencent par la chaîne vide `''` ! Sans `'full'`, `/bindings` serait aussi redirigé vers `/textinterpolation`. `'full'` impose que l'URL restante soit **exactement** `''`.

### L'ordre des routes compte

Le routeur parcourt le tableau **de haut en bas** et prend la **première** route qui correspond (*first match wins*).

> **⚠️ La route `'**'` doit TOUJOURS être la dernière.** Placée au milieu, elle « avalerait » toutes les routes déclarées après elle, qui deviendraient inaccessibles. C'est pourquoi `login` et `register` ont été ajoutées **avant** elle.

C'est exactement le même principe que côté backend Express, où la route `/:id` doit être déclarée après `/organisateurs` (voir `evenementsRouter.ts` dans `Express-API-REST-Evenements`).

---

## 4. Naviguer depuis un template : `routerLink`

On n'utilise **jamais** `href` pour un lien interne : il **rechargerait toute l'application** (perte de l'état, des signals…). On utilise la directive `routerLink`.

```html
<!-- Chemin fixe (login.html) -->
<a routerLink="/register">Créer un compte</a>

<!-- Chemin construit dynamiquement : tableau de segments -->
<a [routerLink]="['/evenements', evenement.id]">Détail</a>   <!-- /evenements/42 -->

<!-- Avec des query params : /login?retour=/evenementsprimeng -->
<a routerLink="/login" [queryParams]="{ retour: '/evenementsprimeng' }">Connexion</a>
```

> **Imports** : `RouterLink` (et `RouterLinkActive`, ci-dessous) doivent figurer dans les `imports` du composant. C'est le cas dans `login.ts` et `register.ts`.

### Mettre en évidence le lien actif : `routerLinkActive`

`routerLinkActive` ajoute une classe CSS au lien quand sa route est active. C'est ce que fait la **première** version du menu, `components/header/header.html` (conservée dans le projet pour comparaison) :

```html
<a routerLink="/textinterpolation" routerLinkActive="active">Text-interpolation</a>
<a routerLink="/bindings" routerLinkActive="active">Bindings</a>
<!-- ... un lien écrit à la main par page -->
```

La classe `.active` est stylée dans `header.scss`.

### Le menu actuel : `header-v2`

Le menu affiché par l'application, `components/header-v2/`, utilise la barre `<p-menubar>` de PrimeNG. On ne lui écrit plus de `<a>` : on lui donne un **tableau de données** (`MenuItem[]`), et c'est lui qui génère les liens `routerLink` :

```typescript
// header-v2.ts (extrait simplifié)
{ label: 'Bindings', routerLink: '/bindings' }
```

Pour savoir quelle page est active, `header-v2.ts` lit l'URL dans les évènements du routeur et la convertit en signal :

```typescript
private urlCourante = toSignal(
  this.router.events.pipe(
    filter((evenement) => evenement instanceof NavigationEnd),
    map((evenement) => evenement.urlAfterRedirects),
  ),
  { initialValue: this.router.url },
);
```

Le détail de ce composant est dans [16_PrimeNG.md](16_PrimeNG.md) (partie 4).

> **Astuce** : sur un lien vers `/` (accueil), ajoutez `[routerLinkActiveOptions]="{ exact: true }"`, sinon il serait considéré actif sur **toutes** les pages.

---

## 5. Naviguer depuis le code : le service `Router`

Après une action (connexion réussie, déconnexion, enregistrement…), on navigue **par programmation** avec le service `Router`.

| Méthode | Paramètre | Exemple |
|---------|-----------|---------|
| `navigate()` | tableau de segments (+ options) | `router.navigate(['/login'], { queryParams: { retour: '/x' } })` |
| `navigateByUrl()` | URL complète (chaîne) | `router.navigateByUrl('/')` |

Exemples du projet :

```typescript
// components/login/login.ts : après la connexion, retour à la page demandée
this.router.navigateByUrl(this.pageDeRetour());

// components/header-v2/header-v2.ts : après la déconnexion, retour à l'accueil
private seDeconnecter(): void {
  this.auth.logout();
  this.router.navigateByUrl('/');
}

// interceptors/auth-interceptor.ts : token refusé par le serveur (401)
router.navigate(['/login'], { queryParams: { retour: router.url } });
```

> **Navigation relative** : par défaut, `navigate()` part de la **racine**. Pour naviguer par rapport à la route courante, on précise `relativeTo` :
> ```typescript
> private route = inject(ActivatedRoute);
> this.router.navigate(['ex03-surface'], { relativeTo: this.route });
> ```

---

## 6. Les paramètres de route : `/evenements/:id`

Pour afficher le détail d'**un** élément, on ne crée pas une route par id : on déclare un **paramètre** avec `:`.

```typescript
{ path: 'evenements/:id', component: EvenementDetail }
// correspond à /evenements/1, /evenements/42, /evenements/abc...
```

> Cette page de détail n'existe pas encore dans angulacte : c'est l'exercice 2 du § 13. Le service est prêt : `EvenementService.getEvenementById$(id)`.

### Méthode moderne : recevoir le paramètre dans un `input()`

Avec l'option `withComponentInputBinding()`, le routeur **injecte automatiquement** les paramètres de l'URL dans les `input()` du composant **de même nom**. Elle n'est pas active dans angulacte : il faut l'ajouter dans `app.config.ts`.

```typescript
// app.config.ts
provideRouter(routes, withComponentInputBinding()),
```

```typescript
// evenement-detail.ts
export class EvenementDetail {
  private evenementService = inject(EvenementService);

  // Rempli automatiquement avec la valeur de :id
  id = input.required<string>();

  // Recharge l'évènement à chaque changement d'id (voir 07_Cycle_De_Vie.md)
  evenement = rxResource({
    params: () => this.id(),
    stream: ({ params: id }) => this.evenementService.getEvenementById$(id),
  });
}
```

> **Avantage** : le composant ne dépend plus du routeur. C'est un composant « normal » avec un `input()`, facile à tester et réutilisable.

### Méthode classique : `ActivatedRoute`

On injecte `ActivatedRoute`, qui décrit la route **actuellement affichée**.

```typescript
private route = inject(ActivatedRoute);

// Instantané : valeur au moment de l'appel
const id = this.route.snapshot.paramMap.get('id');

// Observable : suit les changements sans recréer le composant
this.route.paramMap.subscribe((params) => console.log(params.get('id')));
```

> **⚠️ Piège du `snapshot`** : si l'on navigue de `/evenements/1` vers `/evenements/2`, Angular **réutilise** le même composant (même route, autre paramètre). Le `ngOnInit` ne se relance pas et le `snapshot` lu au départ reste `1`. Il faut alors utiliser l'Observable `paramMap`, ou mieux, la méthode `input()` ci-dessus.

> **Les paramètres sont toujours des `string`.** Si vous attendez un nombre : `Number(params.get('id'))`.

---

## 7. Les query params : `/login?retour=/evenementsprimeng`

Les **query params** (après le `?`) servent aux informations **optionnelles** : filtre, tri, page, URL de retour… Ils ne font pas partie du `path` et ne se déclarent pas dans la table de routage.

| | Paramètre de route `:id` | Query param `?cle=valeur` |
|---|---|---|
| Déclaration | dans `path` | aucune |
| Obligatoire ? | oui (sinon la route ne correspond pas) | non |
| Usage | **identifier** une ressource | **options** d'affichage |
| Exemple | `/evenements/42` | `/evenements?organisateur=meetup@exemple.fr` |

Exemple complet du projet : `authGuard` redirige vers le login **en mémorisant** la page demandée, et `Login` y revient après la connexion.

```typescript
// guards/auth-guard.ts : écrire le query param
return router.createUrlTree(['/login'], { queryParams: { retour: state.url } });
```

```typescript
// components/login/login.ts : lire le query param
private pageDeRetour(): string {
  const retour = this.route.snapshot.queryParamMap.get('retour');
  // On n'accepte qu'un chemin INTERNE ("/...", mais pas "//site.com"),
  // pour qu'un lien piégé ne puisse pas nous envoyer sur un autre site.
  return retour && retour.startsWith('/') && !retour.startsWith('//') ? retour : '/';
}
```

Essayez : déconnecté, ouvrez `/evenementsprimeng`. La barre d'adresse affiche `/login?retour=%2Fevenementsprimeng` (le `/` est encodé en `%2F`).

> Avec `withComponentInputBinding()`, les query params sont **eux aussi** injectés dans les `input()` de même nom : `retour = input<string>()`.

---

## 8. Les routes enfants : `children`

Une page peut contenir **sa propre zone de navigation**. Dans angulacte, `/exos-signals` affiche aujourd'hui tous les exercices **les uns sous les autres**. Avec des routes enfants, on pourrait n'en afficher qu'un, choisi dans un menu, et lui donner sa propre URL :

```typescript
// app.routes.ts
{
  path: 'exos-signals',
  component: ExosSignals,           // le composant PARENT
  children: [
    { path: 'ex01-compteur', component: Ex01Compteur },
    { path: 'ex02-signal-texte', component: Ex02SignalTexte },
    { path: 'ex03-surface', component: Ex03Surface },
    { path: '', redirectTo: 'ex01-compteur', pathMatch: 'full' },
  ],
},
```

```html
<!-- exos-signals.html : le parent possède SON PROPRE <router-outlet/> -->
<nav>
  <a routerLink="ex01-compteur" routerLinkActive="active">Compteur</a>
  <a routerLink="ex02-signal-texte" routerLinkActive="active">Texte</a>
  <a routerLink="ex03-surface" routerLinkActive="active">Surface</a>
</nav>

<router-outlet/>   <!-- l'exercice enfant s'affiche ICI -->
```

```
/exos-signals/ex03-surface
 └────┬─────┘ └────┬─────┘
   ExosSignals   Ex03Surface
 (outlet de App)  (outlet de ExosSignals)
```

- Les chemins enfants sont **relatifs** au parent : `ex03-surface` → `/exos-signals/ex03-surface`. De même, dans le template du parent, `routerLink="ex03-surface"` (sans `/`) est relatif à la page courante.
- La route enfant `''` avec `redirectTo` définit l'**exercice par défaut** quand on arrive sur `/exos-signals`.
- Un guard placé sur le parent protège **tous** les enfants (voir `canActivateChild` dans [08_Guards.md](08_Guards.md)).

---

## 9. Le chargement différé (*lazy loading*) : `loadComponent`

Par défaut, **tous** les composants référencés dans `app.routes.ts` sont inclus dans le fichier JavaScript principal, téléchargé au démarrage. Plus l'application grossit, plus le premier affichage est lent.

Avec `loadComponent`, le code d'un composant n'est téléchargé **qu'au moment où l'on visite sa route**. angulacte l'utilise pour les pages PrimeNG et les pages de connexion :

```typescript
// Chargement immédiat (classique) : import en haut du fichier
{ path: 'pipes', component: Pipes },

// Chargement différé : import() dynamique, PAS d'import en haut du fichier
{
  path: 'login',
  loadComponent: () => import('./components/login/login').then((m) => m.Login),
},
```

> **Vérifiez l'effet** : `ng build` liste des *Lazy chunk files*, nommés d'après les composants : `evenement-table-primeng`, `login`, `register`… Ce sont les fichiers téléchargés à la demande. Les mesures du projet (et pourquoi le tableau PrimeNG **devait** passer en lazy loading pour que le build réussisse) sont détaillées dans [16_PrimeNG.md](16_PrimeNG.md), partie 3.

On peut aussi charger **un groupe de routes** d'un coup avec `loadChildren` :

```typescript
{
  path: 'exos-signals',
  loadChildren: () => import('./components/exos-signals/exos-signals.routes').then((m) => m.routes),
},
```

> **Si le composant est exporté par défaut** (`export default class ...`), on peut simplifier : `loadComponent: () => import('./components/login/login')`.

---

## 10. Les autres options utiles d'une route

### a) Le titre de l'onglet : `title`

```typescript
{ path: 'evenements', component: EvenementTableBrut, title: 'Évènements' },
```

Le routeur met à jour `document.title` à chaque navigation : utile pour l'utilisateur (onglets, historique) et pour l'accessibilité (les lecteurs d'écran annoncent le changement de page). Aucune route d'angulacte n'a encore de `title` : l'onglet affiche toujours « Angulacte ».

### b) Les guards : `canActivate`

```typescript
{ path: 'evenementsprimeng', canActivate: [authGuard], loadComponent: ... },  // connecté seulement
{ path: 'login', canActivate: [guestGuard], loadComponent: ... },            // NON connecté seulement
```

Détaillé dans [08_Guards.md](08_Guards.md), mis en œuvre dans [13_Authentification_JWT.md](13_Authentification_JWT.md).

### c) Des données statiques : `data`

```typescript
{ path: 'admin', component: Admin, data: { roleRequis: 'admin' } },
// lu avec : inject(ActivatedRoute).snapshot.data['roleRequis']
```

---

## 11. Le routing en production

En développement, `ng serve` renvoie **toujours** `index.html`, quelle que soit l'URL. En production, ce n'est pas automatique : si l'utilisateur rafraîchit `/evenements`, le serveur web cherche un fichier `evenements`… qui n'existe pas → **erreur 404 du serveur**.

Solution : configurer le serveur pour renvoyer `index.html` pour toute URL inconnue (*fallback*), comme l'indique [10_mise_en_production.md](10_mise_en_production.md).

- **Nginx** : `try_files $uri $uri/ /index.html;`
- **GitHub Pages** (qui ne permet aucune configuration serveur) : on publie une copie de `index.html` nommée `404.html`. GitHub la sert pour toute URL inconnue, et Angular affiche alors la bonne route.

Pensez aussi au `--base-href` quand l'application n'est pas à la racine du domaine (voir [11_publication_githubpages.md](11_publication_githubpages.md)) : sans lui, le routeur construit des URL fausses.

---

## 12. Erreurs fréquentes

| Symptôme | Cause probable |
|---|---|
| `'router-outlet' is not a known element` | `RouterOutlet` absent des `imports` du composant |
| Le lien ne fait rien / `routerLink` affiché tel quel | `RouterLink` absent des `imports` |
| La page se recharge entièrement au clic | `href` utilisé à la place de `routerLink` |
| Une page affiche Signals au lieu du bon composant | la route est déclarée **après** `'**'`, ou faute de frappe dans le chemin (aucune erreur de compilation : la route `'**'` prend le relais) |
| Toutes les pages redirigent vers l'accueil | `pathMatch: 'full'` oublié sur la route `''` |
| `/evenementsprimeng` renvoie vers `/login` | c'est voulu : la route est protégée par `authGuard` (connectez-vous avec `admin` / `admin123`) |
| Le détail ne change pas en passant de `/x/1` à `/x/2` | lecture du `snapshot` dans `ngOnInit` (§ 6) |
| L'`input()` du paramètre reste `undefined` | `withComponentInputBinding()` absent, ou nom de l'`input()` ≠ nom du paramètre |
| 404 du serveur après un rafraîchissement en production | pas de *fallback* vers `index.html` (§ 11) |

---

## 13. Exercices

1. **Page introuvable** : créez un composant `NotFound` (« Cette page n'existe pas », avec un lien vers l'accueil) et utilisez-le pour la route `'**'` à la place de `Signals`.
2. **Page de détail** : créez un composant `EvenementDetail` sur la route `evenements/:id`. Il récupère l'id via un `input()` (ajoutez `withComponentInputBinding()`) et affiche l'évènement avec `EvenementService.getEvenementById$()`. Dans `EvenementTableBrut` (`/evenements`), rendez chaque titre cliquable avec `[routerLink]="['/evenements', evenement.id]"`. Attention à l'ordre : `evenements/:id` ne doit pas être capturée par une autre route.
3. **Bouton retour** : dans `EvenementDetail`, ajoutez un bouton « Retour à la liste » qui utilise `Router.navigate()`.
4. **Titre des pages** : ajoutez un `title` à 5 routes de `app.routes.ts` et vérifiez le nom de l'onglet.
5. **Filtre dans l'URL** : sur `/evenements`, ajoutez un filtre par organisateur stocké en query param (`/evenements?organisateur=meetup@exemple.fr`). Rafraîchissez la page : le filtre doit être conservé. Le service propose `getEvenementsByOrganisateur$(email)`.
6. **Routes enfants** : appliquez le § 8 à `/exos-signals` : un menu de liens `routerLinkActive` et un `<router-outlet/>` dans `exos-signals.html`, un exercice par URL.
7. **Lazy loading** : passez `Pipes` et `ExosBindings` en `loadComponent`, lancez `ng build` et comparez la ligne *Initial total* avant / après.

---

## 14. Récapitulatif

| Besoin | Outil |
|--------|-------|
| Associer une URL à un composant | `Routes` dans `app.routes.ts` + `provideRouter()` |
| Indiquer où afficher la page | `<router-outlet/>` |
| Lien dans un template | `routerLink` (+ `routerLinkActive`) |
| Navigation depuis le code | `Router.navigate()` / `navigateByUrl()` |
| Identifier une ressource dans l'URL | paramètre `:id` → `input()` ou `ActivatedRoute.paramMap` |
| Options d'affichage dans l'URL | query params → `queryParamMap` |
| Rediriger / URL inconnue | `redirectTo` + `pathMatch: 'full'` / `'**'` en dernier |
| Sous-navigation dans une page | `children` + `<router-outlet/>` dans le parent |
| Alléger le chargement initial | `loadComponent` / `loadChildren` |
| Titre de l'onglet | `title` |
| Contrôler l'accès | `canActivate`, `canMatch`… ([08_Guards.md](08_Guards.md)) |

Le routeur transforme une page unique en une **véritable application navigable** : chaque écran a son adresse, que l'on peut partager, mettre en favori et retrouver avec le bouton *Précédent*.
