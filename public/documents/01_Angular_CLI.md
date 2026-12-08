# Créer un projet Angular pas à pas

Ce guide décrit la création d'un projet Angular avec le CLI, la structure générée, puis les grands principes du framework. Tous les exemples sont tirés du projet de la formation, **angulacte** (Angular 22).

---

## 1. Pré-requis

- **Node.js** : Angular 22 exige Node **22.22.3 ou plus** (ou 24.15+, ou 26+). Vérifiez avec `node --version`.
- **npm** (installé avec Node).
- **Angular CLI** installé globalement :

```powershell
npm install -g @angular/cli
ng version
```

---

## 2. Création du projet pas à pas

### Étape 1 — Générer le projet

Placez-vous dans le dossier parent puis exécutez :

```powershell
ng new angulacte
```

Le CLI pose quelques questions, notamment :

1. **Which stylesheet format would you like to use?** → `SCSS` (choix du projet)
2. **Do you want to enable Server-Side Rendering (SSR)?** → `No` pour débuter

Le routing est ajouté d'office (fichier `app.routes.ts`) : il n'y a plus de question à ce sujet.

Variante non interactive, avec le **préfixe** utilisé dans angulacte :

```powershell
ng new angulacte --style=scss --ssr=false --prefix=cam
```

> **Le préfixe** (`cam` ici, `app` par défaut) précède le sélecteur de chaque composant généré : `cam-header`, `cam-footer`, `cam-login`… Il évite les collisions avec les balises HTML et celles des bibliothèques. Il est enregistré dans `angular.json` (`"prefix": "cam"`).

### Étape 2 — Entrer dans le projet

```powershell
cd angulacte
```

### Étape 3 — Lancer le serveur de développement

```powershell
ng serve --open
# ou : npm start
```

L'application est disponible sur `http://localhost:4200`. Le rechargement est automatique à chaque modification. Si le port 4200 est déjà pris (un autre projet ouvert), choisissez-en un autre : `ng serve --port 4300`.

### Étape 4 — Générer un premier composant

Dans angulacte, tous les composants sont rangés dans `src/app/components/` :

```powershell
ng generate component components/header
# ou plus court :
ng g c components/header
```

Le CLI crée quatre fichiers (depuis Angular 20, **sans** le suffixe `.component`) :

- `src/app/components/header/header.ts` : la classe `Header`, sélecteur `cam-header`
- `src/app/components/header/header.html` : le template
- `src/app/components/header/header.scss` : les styles
- `src/app/components/header/header.spec.ts` : le test unitaire

Les autres générateurs utilisés dans le projet :

| Commande | Fichier créé |
|---|---|
| `ng g s services/evenement-service` | `services/evenement-service.ts` (classe `EvenementService`) |
| `ng g guard guards/auth` | `guards/auth-guard.ts` (fonction `authGuard`) |
| `ng g interceptor interceptors/auth` | `interceptors/auth-interceptor.ts` (fonction `authInterceptor`) |

Les interfaces du dossier `model/` (`IEvenement.ts`, `IAuth.ts`…) sont de simples fichiers TypeScript créés à la main.

---

## 3. Structure du projet angulacte

```
angulacte/
├── node_modules/                 # Dépendances npm (ne jamais modifier à la main)
├── public/                       # Fichiers copiés tels quels dans le build
│   ├── beard.svg                 #   le logo du header
│   ├── favicon.ico
│   └── documents/                #   ces supports de cours (.md)
├── src/
│   ├── index.html                # La page HTML hôte : contient <cam-root>
│   ├── main.ts                   # Point d'entrée : bootstrapApplication(App, appConfig)
│   ├── styles.scss               # Styles globaux
│   └── app/
│       ├── app.ts / .html / .scss / .spec.ts   # Le composant racine App
│       ├── app.config.ts         # Les providers globaux (routeur, HttpClient, PrimeNG)
│       ├── app.routes.ts         # La table de routage
│       ├── components/           # Un dossier par composant (header-v2, login, signals...)
│       ├── services/             # auth-service, evenement-service, preferences-service
│       ├── model/                # Les interfaces TypeScript (IEvenement, IAuth...)
│       ├── guards/               # authGuard, guestGuard
│       ├── interceptors/         # authInterceptor
│       ├── validators/           # Validateurs de formulaires réactifs
│       └── testing/              # Outils réservés aux tests (faux token JWT)
├── angular.json                  # Configuration du CLI (build, serve, test, budgets)
├── package.json                  # Dépendances et scripts npm
├── tsconfig.json                 # Configuration TypeScript commune
├── tsconfig.app.json             # ... pour l'application
└── tsconfig.spec.json            # ... pour les tests
```

> Il n'y a plus de dossier `assets/` ni `environments/` par défaut : les fichiers statiques vont dans `public/`, et les environnements se créent à la demande (`ng generate environments`, voir [10_mise_en_production.md](10_mise_en_production.md)).

### Fichiers clés

| Fichier | Rôle |
|---|---|
| `main.ts` | Démarre l'application : `bootstrapApplication(App, appConfig)` |
| `app.ts` | Composant racine `App` (sélecteur `cam-root`) |
| `app.html` | Le « squelette » de toutes les pages : header, `<router-outlet/>`, footer |
| `app.config.ts` | Fournit les services globaux : `provideRouter`, `provideHttpClient`, `providePrimeNG` |
| `app.routes.ts` | Associe chaque URL à un composant |
| `angular.json` | Configure le build, le serveur, les styles globaux (dont `primeicons.css`) et les budgets |
| `package.json` | Scripts (`start`, `build`, `test`) et dépendances |

Le squelette de l'application, `app.html` :

```html
<cam-header-v2></cam-header-v2>
<h1>Bienvenue Schiltigheim</h1>
<hr>
<router-outlet/>          <!-- la page de la route courante s'affiche ici -->
<hr>
<cam-footer></cam-footer>
```

---

## 4. Les grands principes du framework Angular

### 4.1 Architecture par composants

Une application Angular est un **arbre de composants**. Chaque composant regroupe :
- une **classe TypeScript** (les données et la logique),
- un **template HTML** (la vue),
- des **styles** (SCSS), **encapsulés** : ils ne s'appliquent qu'à ce composant.

```typescript
// components/footer/footer.ts
@Component({
  imports: [CommonModule, FormsModule],
  selector: 'cam-footer',
  styleUrl: './footer.scss',
  templateUrl: './footer.html',
})
export class Footer {
  preferenceService = inject(PreferencesService);
}
```

### 4.2 Composants standalone

Depuis Angular 19, tout composant est **standalone** par défaut : inutile d'écrire `standalone: true`, et plus de `NgModule`. Chaque composant déclare lui-même, dans `imports`, ce que son template utilise : directives, autres composants, modules PrimeNG…

```typescript
@Component({
  imports: [RouterOutlet, HeaderV2, Footer],   // app.ts
  selector: 'cam-root',
  templateUrl: './app.html',
})
export class App {}
```

> Oublier un import provoque une erreur de compilation explicite : `'cam-footer' is not a known element`.

### 4.3 Templates et data binding

| Syntaxe | Type | Exemple dans angulacte |
|---|---|---|
| `{{ valeur }}` | Interpolation | `{{ produit().label }}` |
| `[propriete]="expr"` | Property binding | `[produit]="produitItem"` |
| `(event)="handler()"` | Event binding | `(click)="voter('pour')"` |
| `[(ngModel)]="x"` | Two-way binding | `<select [(ngModel)]="selectedSousComposant">` (nécessite `FormsModule`) |

Pages de démonstration : `/textinterpolation`, `/bindings`, et les exercices de [02_exos_bindings.md](02_exos_bindings.md).

### 4.4 Le control flow

```html
@if (user) {
  <div>{{ user.name }}</div>
} @else {
  <p>Non connecté</p>
}

@for (item of items; track item.id) {
  <li>{{ item.label }}</li>
} @empty {
  <li>Aucun élément</li>
}

@switch (status) {
  @case ('ok') { <p>OK</p> }
  @default { <p>...</p> }
}
```

> Les anciennes directives `*ngIf` / `*ngFor` fonctionnent encore, mais le projet utilise exclusivement la nouvelle syntaxe (page `/control-flow`).

### 4.5 Services et injection de dépendances

Les **services** centralisent la logique partagée et les appels HTTP. Dans Angular 22, on les déclare avec `@Service()` :

```typescript
// services/evenement-service.ts
@Service()
export class EvenementService {
  private http = inject(HttpClient);

  getAllEvenements$(): Observable<IEvenement[]> {
    return this.http.get<IEvenement[]>(`${API_URL}/evenements`);
  }
}
```

`@Service()` crée un service **fourni automatiquement** à toute l'application, en un seul exemplaire (singleton). C'est l'équivalent de l'écriture historique `@Injectable({ providedIn: 'root' })`, que vous rencontrerez dans beaucoup de projets.

On récupère un service avec `inject()` :

```typescript
export class EvenementTableBrut {
  private evenementService = inject(EvenementService);
}
```

### 4.6 Routing

Le routing affiche un composant selon l'URL, sans recharger la page :

```typescript
// app.routes.ts (extrait)
export const routes: Routes = [
  { path: '', redirectTo: 'textinterpolation', pathMatch: 'full' },
  { path: 'textinterpolation', component: TextInterpolation },
  { path: 'bindings', component: Bindings },
  { path: 'evenements', component: EvenementTableBrut },
  { path: '**', component: Signals },
];
```

Tout est détaillé dans [05_Routing.md](05_Routing.md).

### 4.7 Signals

Les **signals** sont le modèle de réactivité d'Angular : quand un signal change, Angular met à jour précisément les endroits qui le lisent.

```typescript
import { signal, computed } from '@angular/core';

count = signal(0);
double = computed(() => this.count() * 2);

increment() {
  this.count.update(v => v + 1);
}
```

Page de démonstration : `/signals`. Exercices : [03_Signals.md](03_Signals.md).

### 4.8 RxJS et Observables

`HttpClient` renvoie des **Observables**. La requête ne part qu'au moment de l'abonnement :

```typescript
// components/evenement-table-brut/evenement-table-brut.ts
this.evenementService.getAllEvenements$().subscribe({
  next: (data) => this.mesEventTable.set(data),
  error: (err) => console.log(err),
});
```

Pour passer d'un Observable à un signal, on utilise `toSignal()` (c'est ce que fait `header-v2.ts` avec les évènements du routeur).

### 4.9 Formulaires

Angular propose trois approches, toutes présentes dans le projet :

| Approche | Principe | Dans angulacte |
|---|---|---|
| **Template-driven** (`FormsModule`) | `[(ngModel)]` dans le HTML | exercices `eb06` à `eb10`, le `<select>` du footer |
| **Reactive Forms** (`ReactiveFormsModule`) | `FormGroup` / `FormControl` en TypeScript | `evenement-form-primeng` |
| **Signal Forms** (`@angular/forms/signals`) | le modèle est un `signal()`, `form()` + `[formField]` | `login`, `register` ([09_Signal_Forms.md](09_Signal_Forms.md)) |

### 4.10 HttpClient

```typescript
// app.config.ts
providers: [provideHttpClient(withInterceptors([authInterceptor]))]

// dans un service
private http = inject(HttpClient);
getData() { return this.http.get<IEvenement[]>(`${API_URL}/evenements`); }
```

Voir [12_HttpClient_Interceptors.md](12_HttpClient_Interceptors.md).

### 4.11 Pipes

Les pipes transforment une valeur **à l'affichage**, sans modifier la donnée (page `/pipes`) :

```html
{{ prix | currency:'EUR' }}
{{ evenement.date | date:'dd/MM/yyyy HH:mm' }}
{{ nom | uppercase }}
```

### 4.12 Tests

- **Tests unitaires** : **Vitest** (Angular 21+ ; Karma/Jasmine dans les anciens projets), qui exécute les tests dans **jsdom**, un navigateur simulé.

  ```powershell
  ng test                    # mode « watch » : relance à chaque modification
  ng test --watch=false      # une seule exécution
  ```

- **Tests de bout en bout (E2E)** : Playwright ou Cypress, à ajouter au projet.

---

## 5. Cycle de développement type

1. `ng new` : créer le projet
2. `ng serve` : développer en local
3. `ng g component|service|guard|interceptor...` : générer les briques
4. Écrire la logique et les tests
5. `ng test` : exécuter les tests
6. `ng build` : préparer la mise en production (la configuration `production` est celle par défaut)
7. Déployer le contenu de `dist/angulacte/browser/` sur un serveur statique ([10_mise_en_production.md](10_mise_en_production.md), [11_publication_githubpages.md](11_publication_githubpages.md))

---

## 6. Aller plus loin

- Documentation officielle : https://angular.dev
- Bibliothèque de composants : **PrimeNG**, utilisée dans ce projet (voir [16_PrimeNG.md](16_PrimeNG.md))
- State management : signals, NgRx SignalStore
- PWA : `ng add @angular/pwa`
- SSR : `ng add @angular/ssr`
