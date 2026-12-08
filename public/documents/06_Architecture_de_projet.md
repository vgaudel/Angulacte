# Architecturer un projet Angular

> **Public visé** : développeuses et développeurs connaissant déjà Angular.
> **Objectif** : comparer les grandes stratégies d'architecture d'un projet Angular, comprendre leurs compromis, et savoir choisir celle qui convient à un contexte donné (taille d'équipe, durée de vie du produit, contraintes métier).

---

## 1. Pourquoi parler d'architecture ?

Angular est un framework **opiniâtre** : il impose déjà beaucoup de choses (composants, injection de dépendances, routing, réactivité). Pourtant, il laisse une question ouverte et lourde de conséquences : **comment organiser les dossiers, les responsabilités et les dépendances ?**

Une bonne architecture n'est pas un but esthétique. Elle répond à des besoins concrets :

- **Trouver rapidement** où se trouve un bout de code.
- **Limiter l'impact d'un changement** (modifier une fonctionnalité sans casser les autres).
- **Permettre à plusieurs personnes** de travailler en parallèle sans se marcher dessus.
- **Faciliter les tests** et le remplacement de composants techniques.
- **Contrôler le poids** des bundles livrés au navigateur (lazy loading).

> **Règle directrice** : l'architecture doit rendre les changements **fréquents faciles** et les changements **rares possibles**.

---

## 2. Les principes transverses (valables quelle que soit l'approche)

Avant de comparer les organisations de dossiers, posons les principes qui les sous-tendent.

### a) Séparation des responsabilités (SoC)

On distingue trois grandes familles de code :

| Couche | Rôle | Exemples |
|--------|------|----------|
| **Présentation** | Afficher et capter les interactions | Composants, templates, directives |
| **Logique métier / état** | Décider, orchestrer, conserver l'état | Services, stores (signals, NgRx) |
| **Accès aux données** | Parler au monde extérieur | Services HTTP, repositories, mappers |

### b) Le sens des dépendances

Une architecture saine impose un **sens unique** aux dépendances :

```
Présentation  ──►  Logique métier  ──►  Accès aux données
```

La couche de présentation ne doit **jamais** être importée par la couche de données. Ce principe (proche de la *Clean Architecture*) protège le cœur métier des détails techniques.

### c) Composants « intelligents » vs « présentation »

- **Smart / Container** : injectent des services, gèrent l'état, orchestrent.
- **Dumb / Presentational** : reçoivent des `input()`, émettent des `output()`, ne connaissent aucun service.

Ce découpage améliore la testabilité et la réutilisation.

### d) Cohésion et couplage

- **Forte cohésion** : ce qui change ensemble vit ensemble.
- **Faible couplage** : les modules se connaissent le moins possible (via des interfaces, pas des implémentations).

---

## 3. Les grandes stratégies d'organisation

Il existe principalement **trois** manières d'organiser l'arborescence d'un projet Angular. Elles ne s'excluent pas totalement : les projets matures combinent souvent la 2 et la 3.

### 3.1 Organisation « par type technique » (layer-by-type)

On regroupe les fichiers selon **ce qu'ils sont**.

```
src/app/                          (angulacte)
├── components/
│   ├── bindings/
│   ├── evenement-form-primeng/
│   ├── evenement-table-primeng/
│   ├── header-v2/
│   ├── login/
│   ├── register/
│   └── ... (une vingtaine d'autres)
├── services/
│   ├── auth-service.ts
│   ├── evenement-service.ts
│   └── preferences-service.ts
├── model/
│   ├── IAuth.ts
│   └── IEvenement.ts
├── guards/
│   └── auth-guard.ts
├── interceptors/
│   └── auth-interceptor.ts
└── validators/
    ├── champs-differents-validator.ts
    └── titre-evenement-unique-asyncvalidator.ts
```

> C'est l'organisation de **ce projet de formation**, angulacte : parfaite pour apprendre, car chaque concept a son tiroir. On voit déjà sa limite : la fonctionnalité « évènements » est répartie dans **quatre** dossiers (`components/`, `services/`, `model/`, `validators/`).

**Avantages**
- Très simple à comprendre, idéal en apprentissage et sur les petits projets.
- On sait immédiatement où ranger « un service » ou « un pipe ».

**Inconvénients**
- Une seule fonctionnalité est **éparpillée** dans plusieurs dossiers.
- Ne passe pas bien à l'échelle : à 200 composants, le dossier `components/` devient illisible.
- Encourage le couplage : tout le monde peut tout importer.

**Quand la choisir ?** Prototypes, POC, projets pédagogiques, très petites applications.

---

### 3.2 Organisation « par fonctionnalité » (feature-based)

On regroupe les fichiers selon **ce à quoi ils servent** métier. C'est aujourd'hui l'approche **recommandée par défaut**.

Voici à quoi ressemblerait angulacte réorganisé de cette façon :

```
src/app/
├── core/                  # Singletons, chargés une seule fois
│   ├── auth/
│   │   ├── auth-service.ts
│   │   ├── auth-interceptor.ts
│   │   └── auth-guard.ts
│   ├── api-url.ts         # l'adresse du backend, partagée par tous les services
│   └── layout/            # header-v2, footer
├── shared/                # Réutilisable, sans état, sans dépendance métier
│   ├── pipes/
│   └── validators/        # champs-differents-validator.ts
└── features/              # Une fonctionnalité = un dossier autonome
    ├── evenements/
    │   ├── evenement-table-primeng/
    │   ├── evenement-form-primeng/
    │   ├── evenement-service.ts
    │   ├── IEvenement.ts
    │   ├── titre-evenement-unique-asyncvalidator.ts
    │   └── evenements.routes.ts
    ├── compte/
    │   ├── login/
    │   ├── register/
    │   └── compte.routes.ts
    └── cours/             # bindings, signals, pipes, exos-*...
```

Trois zones apparaissent, c'est le cœur du modèle :

| Dossier | Contenu | Règle d'or |
|---------|---------|------------|
| **`core/`** | Services singletons, intercepteurs, garde d'authentification | Importé **une seule fois** au démarrage |
| **`shared/`** | Briques réutilisables **sans logique métier** (boutons, pipes, directives) | Ne dépend d'**aucune** feature |
| **`features/`** | Le métier, découpé par domaine | Une feature ignore les autres features |

**Avantages**
- **Forte cohésion** : tout ce qui concerne « évènements » est au même endroit.
- **Lazy loading naturel** : chaque feature possède ses propres routes et se charge à la demande.
- Facilite le travail en équipe : une équipe = une feature.
- Supprimer une fonctionnalité = supprimer un dossier.

**Inconvénients**
- Nécessite de la **discipline** sur les frontières (ne pas importer une feature depuis une autre).
- La distinction `shared` / `core` / `feature` demande un peu d'expérience.

**Quand la choisir ?** La majorité des applications professionnelles, du petit au grand projet.

---

### 3.3 Architecture en couches / Clean Architecture (par domaine)

On pousse la séparation plus loin : à l'intérieur de chaque feature, on isole explicitement les **couches**. Popularisée par des approches comme *Nx*, *DDD* (Domain-Driven Design) et la *Clean Architecture*.

```
features/evenements/
├── feature/          # Composants « smart », routes, orchestration UI
├── ui/               # Composants « dumb » de présentation
├── domain/           # Modèles, logique métier, état (stores)
│   ├── models/
│   ├── store/
│   └── services/     # Cas d'usage (use-cases)
└── data-access/      # Appels HTTP (EvenementService), mappers, DTO
```

Chaque couche a un rôle strict et un **sens de dépendance imposé** :

```
feature ──► ui ──► domain ◄── data-access
```

**Avantages**
- Frontières **explicites et vérifiables** (avec Nx, on peut interdire techniquement les imports interdits).
- Cœur métier (`domain`) **totalement indépendant** d'Angular et du réseau → tests unitaires triviaux.
- Idéal pour les **grosses équipes** et les **monorepos** longue durée.

**Inconvénients**
- **Verbeux** : beaucoup de fichiers et d'indirections pour une petite fonctionnalité.
- Sur-dimensionné pour une application simple (over-engineering).
- Courbe d'apprentissage réelle pour l'équipe.

**Quand la choisir ?** Grandes applications, monorepos, domaines métier complexes et durables, équipes multiples.

---

## 4. Tableau de synthèse

| Critère | Par type (3.1) | Par fonctionnalité (3.2) | En couches / Clean (3.3) |
|---------|:--------------:|:------------------------:|:------------------------:|
| Courbe d'apprentissage | facile | modérée | élevée |
| Passage à l'échelle | faible | bon | excellent |
| Lazy loading | difficile | naturel | naturel |
| Travail en équipe | limité | bon | excellent |
| Risque d'over-engineering | faible | faible | élevé si petit projet |
| Cas typique | POC, formation | apps pro courantes | monorepo, DDD |

---

## 5. Les briques Angular au service de l'architecture

L'architecture ne tient pas qu'aux dossiers : Angular fournit des mécanismes concrets pour matérialiser les frontières.

### a) Composants standalone (disponibles depuis Angular 15, par défaut depuis Angular 19)

Les `NgModule` ne sont plus nécessaires. Chaque composant déclare ses propres dépendances via `imports`. L'architecture repose désormais sur les **dossiers et les routes**, plus sur les modules.

```typescript
@Component({
  selector: 'cam-evenement-table-primeng',
  imports: [TableModule, ButtonModule, EvenementFormPrimeng],
  templateUrl: './evenement-table-primeng.html',
})
export class EvenementTablePrimeng {}
```

### b) Le lazy loading par les routes

C'est le levier de performance majeur : ne charger le code d'une feature que lorsqu'on y navigue.

angulacte le fait déjà page par page (`loadComponent`) pour les écrans PrimeNG et les pages de connexion. Dans une organisation par fonctionnalité, on charge **toute une feature** d'un coup :

```typescript
// app.routes.ts
export const routes: Routes = [
  {
    path: 'evenements',
    loadChildren: () =>
      import('./features/evenements/evenements.routes').then((m) => m.EVENEMENTS_ROUTES),
  },
];
```

### c) L'injection de dépendances comme frontière

`inject()` et les tokens permettent de dépendre d'une **abstraction** plutôt que d'une implémentation. Le composant demande « un `EvenementService` », sans savoir qui le fabrique :

```typescript
export class EvenementTablePrimeng {
  private evenementService = inject(EvenementService); // dépendance injectée
}
```

C'est ce qui permet, en test, de remplacer une pièce sans toucher au composant :

```typescript
TestBed.configureTestingModule({
  providers: [
    provideHttpClient(),
    provideHttpClientTesting(),   // le « vrai » backend est remplacé par un faux, piloté par le test
    // ou bien : remplacer le service entier
    // { provide: EvenementService, useValue: { getAllEvenements$: () => of([]) } },
  ],
});
```

### d) La gestion d'état

Selon la complexité :

- **Local** : `signal()` / `computed()` dans le composant.
- **Partagé simple** : un service `@Service()` exposant des signals. Exemples du projet : `PreferencesService` (la couleur préférée, lue par le header et le footer) et `AuthService` (l'utilisateur connecté, lu par le menu, les guards et l'intercepteur).
- **Complexe** : un store dédié (NgRx SignalStore, etc.) dans la couche `domain`.

---

## 6. Erreurs fréquentes à éviter

- **Le dossier `shared/` fourre-tout** : il finit par tout contenir. Règle : `shared` ne doit contenir **aucune logique métier**.
- **Les dépendances croisées entre features** : `produits` qui importe `utilisateurs`. Si un besoin commun émerge, il remonte dans `shared` ou `core`.
- **Sur-architecturer trop tôt** : appliquer la Clean Architecture sur une app de 5 écrans. Commencez simple, refactorez quand la douleur apparaît.
- **Composants « dieux »** : un composant qui fait l'appel HTTP, la validation, l'affichage et la navigation. Séparez smart / dumb.
- **Ignorer le lazy loading** : tout charger au démarrage alourdit le premier rendu.

---

## 7. Comment choisir ? Un arbre de décision

```mermaid
flowchart TD
    A[Nouveau projet Angular] --> B{Durée de vie et taille ?}
    B -->|POC / formation / jetable| C[Par type technique]
    B -->|Application pro standard| D[Par fonctionnalité<br/>core / shared / features]
    D --> E{Domaine complexe<br/>ou monorepo multi-équipes ?}
    E -->|Non| D
    E -->|Oui| F[Ajouter les couches<br/>feature / ui / domain / data-access]
```

> **Conseil pratique** : démarrez presque toujours en **feature-based** (3.2). C'est le meilleur rapport bénéfice/effort. Faites évoluer vers les couches (3.3) **feature par feature**, uniquement là où la complexité le justifie.

---

## 8. À retenir

- L'architecture sert à maîtriser le **changement**, pas à faire joli.
- Trois grandes stratégies : **par type**, **par fonctionnalité**, **en couches**.
- Le **feature-based** (`core` / `shared` / `features`) est le choix par défaut recommandé.
- Respectez le **sens des dépendances** et la distinction **smart / dumb**.
- Les outils Angular (standalone, lazy loading, DI, signals) sont les leviers concrets qui matérialisent ces frontières.
- **Commencez simple**, refactorez quand la douleur devient réelle : évitez l'over-engineering.

---

## 9. Pour aller plus loin (pistes d'atelier)

1. **Refactoring guidé** : regroupez tout le domaine « évènements » d'angulacte (`evenement-table-brut`, `evenement-table-primeng`, `evenement-form-primeng`, `evenement-service.ts`, `IEvenement.ts`, `titre-evenement-unique-asyncvalidator.ts`) dans `features/evenements/`, avec un fichier `evenements.routes.ts` chargé par `loadChildren`. Les tests (`ng test`) doivent toujours passer.
2. **Frontières explicites** : `evenement-service.ts` importe la constante `API_URL` depuis `auth-service.ts`. Un service « évènements » dépend donc du service d'authentification, uniquement pour connaître l'adresse du serveur. Déplacez `API_URL` dans un fichier neutre (`core/api-url.ts`, ou un fichier d'environnement, voir [10_mise_en_production.md](10_mise_en_production.md)), dont dépendent les deux services.
3. **Smart vs Dumb** : `EvenementTablePrimeng` charge les données **et** les affiche. Scindez-le : un composant *container* qui appelle `EvenementService`, et un composant de présentation qui reçoit la liste par `input()` et émet les demandes de suppression par `output()`.
4. **Mesure d'impact** : passez une route en lazy loading et observez la différence de taille du bundle initial (`ng build`, ligne *Initial total*). Point de départ : les mesures de [16_PrimeNG.md](16_PrimeNG.md), partie 3.

