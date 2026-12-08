# Exercices — PrimeNG Components

Ce chapitre se lit en trois temps :

1. **Installer et configurer PrimeNG** : ce qui a été fait dans le projet `angulacte`, et pourquoi.
2. **Dix exercices** pour découvrir les principaux composants, du plus simple au plus complet.
3. **Un exemple complet tiré du projet** : le formulaire et le tableau des évènements, branchés sur le backend, puis la barre de navigation responsive de l'application (`header-v2`). Les extraits de code sont copiés des fichiers du projet (raccourcis avec `...` quand c'est utile) : ouvrez-les à côté pour suivre.

> Versions utilisées : Angular 22, PrimeNG 22.1, thème Aura.

---

## ⚠️ Avant de commencer — la licence de PrimeNG

Depuis ses dernières versions, PrimeNG **n'est plus sous licence MIT**. Il est distribué sous la **PrimeUI License** :

| Licence | Pour qui ? | Prix |
|---------|------------|------|
| **Community** | particuliers, **étudiants**, associations, projets open source non commerciaux, et organisations de **moins de 10 employés / 5 développeurs / 1 M$ de chiffre d'affaires** | gratuite (renouvellement annuel) |
| **Commercial** | toutes les autres organisations | payante, par développeur |

Dans les deux cas, une **clé de licence** est nécessaire. Elle s'obtient sur [primeui.dev/licenses](https://primeui.dev/licenses) et se déclare dans la configuration (voir l'étape 2 ci-dessous). **Sans clé valide, un bandeau rouge d'avertissement s'affiche**, fixé en bas à droite de la fenêtre.

> **Dans ce projet, aucune clé n'est déclarée : le bandeau est donc visible.** La vérification a lieu une seule fois, au démarrage de l'application, dans `providePrimeNG`. Le bandeau apparaît par conséquent sur **toutes** les pages, y compris celles dont le contenu n'utilise pas PrimeNG (`/bindings`, `/signals`…).

Vérifiez votre éligibilité **avant** d'utiliser PrimeNG dans un projet professionnel.

---

## Rappel — installer et configurer PrimeNG

Voici les trois étapes appliquées au projet. Si vous partez d'un projet vierge, refaites-les dans cet ordre.

### 1. Installer les paquets

```powershell
npm install primeng @primeuix/themes primeicons
```

| Paquet | Version dans `package.json` | Rôle |
|--------|-----------------------------|------|
| `primeng` | `^22.1.6` | les composants (`p-table`, `p-button`, `p-toast`…) |
| `@primeuix/themes` | `^3.1.1` | les thèmes prêts à l'emploi : `Aura` (celui du projet), `Lara`, `Nora`… |
| `primeicons` | `^8.1.0` | la police d'icônes : classes CSS `pi pi-...` |

> PrimeNG s'appuie aussi sur `@angular/cdk`, qu'il déclare comme **dépendance pair** (*peer dependency*). npm l'installe automatiquement : vous le trouverez dans `node_modules`, bien qu'il n'apparaisse pas dans `package.json`.

### 2. Déclarer PrimeNG dans `app.config.ts`

Voici le fichier du projet (sans ses commentaires) :

```typescript
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    providePrimeNG({
      theme: { preset: Aura, options: { darkModeSelector: '.app-dark' } },
    }),
  ]
};
```

Lisons la configuration de `providePrimeNG` morceau par morceau :

| Élément | Rôle |
|---------|------|
| `providePrimeNG({...})` | enregistre la configuration de PrimeNG pour **toute** l'application (même principe que `provideRouter`) |
| `preset: Aura` | le thème : couleurs, arrondis, espacements de tous les composants |
| `darkModeSelector: '.app-dark'` | la condition qui active le mode sombre (voir ci-dessous) |

**Pourquoi `darkModeSelector` ?** Par défaut (valeur `'system'`), PrimeNG suit le réglage clair/sombre du système d'exploitation. Sur un poste réglé en mode sombre, les tableaux et les boutons PrimeNG deviendraient sombres… au milieu d'une application dont le reste (header, titres, textes) resterait clair. Avec `'.app-dark'`, le mode sombre ne s'active que si un élément parent porte la classe `app-dark`. Personne ne l'ajoute dans le projet : l'affichage reste donc toujours clair. Pour proposer un bouton « mode sombre », il suffirait d'ajouter ou de retirer cette classe sur la balise `<html>`.

> 💡 **Le thème est un objet TypeScript**, pas un fichier SCSS. Au démarrage, PrimeNG en tire des variables CSS (`--p-primary-color`, etc.) qu'il injecte dans la page. Pour changer de thème, on modifie une seule ligne (`preset: Lara`) : aucun style à recompiler.

**Pour déclarer une clé de licence**, ajoutez la propriété `license` à côté de `theme` :

```typescript
providePrimeNG({
  theme: { preset: Aura, options: { darkModeSelector: '.app-dark' } },
  license: 'VOTRE-CLE-DE-LICENCE',
}),
```

### 3. Charger les icônes dans `angular.json`

Les icônes `pi pi-...` sont une **police de caractères** accompagnée d'un fichier CSS. Dans le projet, ce fichier est déclaré dans `angular.json`, à côté des styles globaux :

```json
"styles": [
  "node_modules/primeicons/primeicons.css",
  "src/styles.scss"
]
```

Au build, Angular ajoute ce CSS à `styles.css` et copie les fichiers de la police (`primeicons.woff2`, `primeicons.ttf`…) dans le dossier `media/` de `dist`.

> ⚠️ `angular.json` n'est lu qu'au **lancement** de `ng serve`. Après l'avoir modifié, arrêtez le serveur (`Ctrl+C`) et relancez-le, sinon les icônes ne s'afficheront pas.

> Autre méthode possible : écrire `@import "primeicons/primeicons.css";` dans `src/styles.scss`. Le projet a préféré `angular.json`, où l'on voit d'un coup d'œil tous les styles globaux de l'application.

Une icône s'affiche alors avec `<i class="pi pi-sun"></i>`, ou par la propriété `icon` d'un composant : `<p-button icon="pi pi-trash" />`. La liste complète des icônes est sur [primeng.dev/icons](https://primeng.dev/icons).

### 4. Importer un composant

Chaque composant PrimeNG s'importe dans le tableau `imports` du composant standalone qui l'utilise. PrimeNG propose **deux écritures équivalentes** :

```typescript
// a) Le module (écriture utilisée dans le projet)
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';

@Component({
  imports: [ButtonModule, TableModule],
  ...
})
```

```typescript
// b) La classe standalone du composant
import { Button } from 'primeng/button';
import { Slider } from 'primeng/slider';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [Button, Slider, FormsModule],
  ...
})
```

Le module est pratique quand une fonctionnalité regroupe **plusieurs** briques. `TableModule`, par exemple, apporte d'un coup `<p-table>`, la directive `pSortableColumn` et `<p-sorticon>`. Avec les classes standalone, il faudrait importer `Table`, `SortableColumn` et `SortIcon` un par un.

> Les composants de saisie PrimeNG (`p-slider`, `p-checkbox`, `p-autocomplete`…) fonctionnent avec `[(ngModel)]` **et** avec les Reactive Forms (`formControlName`).

> ⚠️ **`<p-button>` est déprécié dans PrimeNG 22.** Il fonctionne toujours (le projet l'utilise), mais VS Code le barre et la documentation recommande désormais la **directive** `pButton`, posée sur un `<button>` natif. Le texte et l'icône se placent alors **dans** la balise :
>
> ```html
> <!-- Composant (déprécié) -->
> <p-button label="Enregistrer" icon="pi pi-save" (onClick)="enregistrer()" />
>
> <!-- Directive recommandée : un vrai <button>, donc un vrai (click) -->
> <button pButton (click)="enregistrer()"><i class="pi pi-save"></i> Enregistrer</button>
> ```
>
> Les exercices ci-dessous utilisent encore `<p-button>`, comme le projet. L'exercice 2 de la section « Exercices sur l'exemple » propose la migration.

Tous les composants sont documentés, avec des démos, sur [primeng.dev](https://primeng.dev).

### Quel composant pour quel besoin ?

| Besoin | PrimeNG | Import |
|--------|---------|--------|
| Barre de navigation responsive | `<p-menubar>` | `primeng/menubar` |
| Bouton | `<p-button>` (ou directive `pButton`) | `primeng/button` |
| Champ texte | `<input pInputText>` (+ `<p-floatlabel>` pour le libellé) | `primeng/inputtext`, `primeng/floatlabel` |
| Curseur | `<p-slider>` | `primeng/slider` |
| Case à cocher | `<p-checkbox>` | `primeng/checkbox` |
| Boutons-tags sélectionnables | `<p-selectbutton [multiple]="true">` | `primeng/selectbutton` |
| Onglets | `<p-tabs>` | `primeng/tabs` |
| Accordéon | `<p-accordion>` | `primeng/accordion` |
| Tableau triable et paginé | `<p-table>` | `primeng/table` |
| Formulaire en étapes | `<p-stepper>` | `primeng/stepper` |
| Autocomplétion | `<p-autocomplete>` | `primeng/autocomplete` |
| Fenêtre modale | `DialogService` (ou `<p-dialog>`) | `primeng/dynamicdialog`, `primeng/dialog` |
| Confirmation | `ConfirmationService` + `<p-confirmdialog>` | `primeng/api`, `primeng/confirmdialog` |
| Notification | `MessageService` + `<p-toast>` | `primeng/api`, `primeng/toast` |
| Message dans la page | `<p-message>` | `primeng/message` |

---

## Exercice 1 — Boutons et variantes ⭐

**Contexte** : `p-button` propose plusieurs variantes visuelles et plusieurs **couleurs sémantiques** (`severity`).

**Objectif** : Créer un composant qui affiche **quatre boutons** côte à côte, chacun ayant une variante différente : **plein** (par défaut), **raised**, **outlined** et **text**.
Un signal `clics` compte le nombre total de fois que **n'importe lequel** de ces boutons a été cliqué.

**Contraintes** :
- Utiliser le composant `Button` (`primeng/button`) et ses propriétés `[raised]="true"`, `variant="outlined"`, `variant="text"`.
- Chaque bouton doit appeler la même méthode d'incrément avec l'évènement `(onClick)`.
- Bonus : donner une `severity` différente à chaque bouton (`success`, `info`, `warn`, `danger`) et ajouter une icône (`icon="pi pi-check"`).
- Afficher le total sous les boutons.

**Affichage attendu** :
```
[ Cliquer ]  [ Cliquer ]  [ Cliquer ]  [ Cliquer ]
              Total clics : 5
```

> 💡 Avec `<p-button>`, le texte passe par la propriété `label` (`<p-button label="Cliquer" />`), et non par le contenu de la balise. Et l'évènement s'appelle `(onClick)` : c'est l'*output* déclaré par le composant.

---

## Exercice 2 — Slider de luminosité ⭐

**Contexte** : `p-slider` permet de saisir une valeur numérique de façon visuelle.

**Objectif** : Créer un composant avec un `p-slider` allant de `0` à `100`.
Afficher sous le curseur la valeur en pourcentage **et** une icône PrimeIcons qui change selon la tranche :

| Plage       | Icône          |
|-------------|----------------|
| 0 – 33      | `pi pi-moon`   |
| 34 – 66     | `pi pi-cloud`  |
| 67 – 100    | `pi pi-sun`    |

**Contraintes** :
- Utiliser `Slider` (`primeng/slider`) avec `[min]`, `[max]` et `[(ngModel)]`.
- La valeur du slider doit piloter l'icône via un `computed()` ou un `@if`.
- Si vous utilisez un signal, liez-le avec `[(ngModel)]="luminosite"` (un `model` ou un signal fonctionne directement).

**Affichage attendu** :
```
[━━━━━━●──────────]
☁ 45 %
```

---

## Exercice 3 — Liste de courses avec checkboxes ⭐

**Contexte** : `p-checkbox` permet de cocher/décocher des éléments de façon accessible.

**Objectif** : Afficher une liste fixe de 6 articles de courses.
Chaque article est accompagné d'un `p-checkbox`.
Afficher en bas le nombre d'articles **cochés** et le nombre **restants**.

**Contraintes** :
- Stocker la liste comme un tableau d'objets `{ nom: string, coche: boolean }`.
- Utiliser `Checkbox` (`primeng/checkbox`) avec **`[binary]="true"`** : sans cette option, la case gère un **tableau** de valeurs et non un booléen.
- Associer chaque case à son libellé : `inputId="pommes"` sur la case, `<label for="pommes">` à côté (cliquer sur le texte coche la case).
- Calculer les comptes avec `computed()` ou directement dans le template.

**Affichage attendu** :
```
☑ Pommes
☐ Pain
☑ Lait
...
Cochés : 2 / 6  —  Restants : 4
```

---

## Exercice 4 — Tags de filtrage ⭐⭐

**Contexte** : dans PrimeNG, `p-chip` sert uniquement à **afficher** un tag : on ne peut pas le sélectionner. Pour une sélection multiple sous forme de boutons-tags, on utilise **`p-selectbutton`** en mode `multiple`.

**Objectif** : Afficher une collection de **catégories** sélectionnables (ex : Fruits, Légumes, Viandes, Poissons, Épices).
Cliquer sur une catégorie la sélectionne / désélectionne.
Afficher sous les boutons la liste des catégories actuellement sélectionnées, chacune sous forme de `p-chip`.

**Contraintes** :
- Utiliser `SelectButton` (`primeng/selectbutton`) avec `[options]`, `[multiple]="true"` et `[(ngModel)]`.
- La valeur liée est un **tableau** des catégories sélectionnées.
- Afficher la sélection avec `Chip` (`primeng/chip`) dans une boucle `@for`.
- La liste affichée doit se mettre à jour dynamiquement.

**Affichage attendu** :
```
[ Fruits ✓ ][ Légumes ][ Viandes ✓ ][ Poissons ][ Épices ]

Sélection : (Fruits) (Viandes)
```

---

## Exercice 5 — Onglets de profil ⭐⭐

**Contexte** : `p-tabs` permet d'organiser du contenu en onglets. Chaque onglet et chaque panneau sont reliés par une **valeur** commune.

**Objectif** : Créer un formulaire de profil réparti sur **trois onglets** :
1. **Identité** — Prénom, Nom
2. **Contact** — Email, Téléphone
3. **Récapitulatif** — Affiche en lecture seule toutes les valeurs saisies

**Contraintes** :
- Utiliser `Tabs`, `TabList`, `Tab`, `TabPanels`, `TabPanel` (`primeng/tabs`) :
  ```html
  <p-tabs value="identite">
      <p-tablist>
          <p-tab value="identite">Identité</p-tab>
          ...
      </p-tablist>
      <p-tabpanels>
          <p-tabpanel value="identite">...</p-tabpanel>
          ...
      </p-tabpanels>
  </p-tabs>
  ```
- Pour les champs : `<input pInputText>` (`InputText`, `primeng/inputtext`), avec un libellé flottant `p-floatlabel` (`FloatLabel`, `primeng/floatlabel`). Le formulaire du projet (`evenement-form-primeng.html`) montre la structure exacte à reproduire.
- Le troisième onglet ne contient aucun champ de saisie, seulement de l'affichage.
- Les données doivent être réactives (ngModel ou signals) : le récapitulatif se met à jour sans action de l'utilisateur.

**Affichage attendu** :
```
[ Identité ]  [ Contact ]  [ Récapitulatif ]

Prénom : [ Jean        ]
Nom    : [ Dupont      ]
```

---

## Exercice 6 — FAQ en accordéon ⭐⭐

**Contexte** : `p-accordion` est idéal pour afficher du contenu de type FAQ.

**Objectif** : Créer une FAQ avec **5 questions/réponses** stockées dans un tableau d'objets.
Chaque entrée est représentée par un `p-accordion-panel`.
Un bouton **Tout fermer** referme tous les panneaux.

**Contraintes** :
- Utiliser `Accordion`, `AccordionPanel`, `AccordionHeader`, `AccordionContent` (`primeng/accordion`).
- Générer les panneaux avec `@for`, en donnant à chacun une valeur unique : `<p-accordion-panel [value]="$index">`.
- La question va dans `p-accordion-header`, la réponse dans `p-accordion-content`.
- Autoriser plusieurs panneaux ouverts en même temps avec `[multiple]="true"`.
- Le bouton « Tout fermer » s'appuie sur **la valeur de l'accordéon** : liée avec `[(value)]` à un signal, elle contient la liste des panneaux ouverts. Il suffit de la vider.

**Affichage attendu** :
```
▼ Qu'est-ce que PrimeNG ?
  PrimeNG est une librairie de composants UI pour Angular...

▶ Quels sont les composants disponibles ?
▶ Comment personnaliser le thème ?
...
              [ Tout fermer ]
```

> 💡 Les panneaux n'ont pas chacun leur propre booléen « ouvert / fermé » : PrimeNG centralise l'état dans **une seule** valeur, portée par l'accordéon. En mode `multiple`, c'est le **tableau** des valeurs des panneaux ouverts (ex. `[0, 2]`). Fermer tout revient donc à le remplacer par `[]`.

---

## Exercice 7 — Tableau de données triable ⭐⭐⭐

**Contexte** : `p-table` est le composant PrimeNG pour afficher des données tabulaires. Le tri, la pagination et le filtrage sont **intégrés** : on lui passe un simple tableau JavaScript, et il s'occupe du reste.

**Objectif** : Afficher un tableau de **8 employés** (nom, département, salaire).
Le tableau doit être **triable** en cliquant sur les en-têtes de colonnes.

**Données de départ** :
```typescript
const employes = [
  { nom: 'Alice',   departement: 'RH',          salaire: 3200 },
  { nom: 'Bob',     departement: 'Informatique', salaire: 4100 },
  { nom: 'Clara',   departement: 'Finance',      salaire: 3800 },
  { nom: 'David',   departement: 'Informatique', salaire: 4500 },
  { nom: 'Emma',    departement: 'RH',          salaire: 3100 },
  { nom: 'Félix',  departement: 'Marketing',    salaire: 3300 },
  { nom: 'Grace',   departement: 'Finance',      salaire: 3900 },
  { nom: 'Hugo',    departement: 'Marketing',    salaire: 3400 },
];
```

**Contraintes** :
- Utiliser `TableModule` (`primeng/table`), et passer le tableau directement : `<p-table [value]="employes">`.
- Décrire l'en-tête et les lignes avec deux templates :
  ```html
  <ng-template #header>
      <tr>
          <th pSortableColumn="nom">Nom <p-sorticon field="nom" /></th>
          ...
      </tr>
  </ng-template>
  <ng-template #body let-employe>
      <tr><td>{{ employe.nom }}</td> ... </tr>
  </ng-template>
  ```
- Afficher les trois colonnes avec les en-têtes cliquables.
- Bonus : ajouter la pagination avec `[paginator]="true"` et `[rows]="5"`, et formater le salaire avec le pipe `currency`.

> 💡 Aucun code TypeScript n'est nécessaire pour le tri : pas de `@ViewChild`, pas de `ngAfterViewInit`. La directive `pSortableColumn` suffit. Le tableau des évènements du projet (`evenement-table-primeng.html`) en est un exemple complet.

---

## Exercice 8 — Formulaire d'inscription en étapes ⭐⭐⭐

**Contexte** : `p-stepper` guide l'utilisateur à travers un processus multi-étapes.

**Objectif** : Créer un formulaire d'inscription **linéaire** en 3 étapes avec `p-stepper` :

1. **Compte** — Nom d'utilisateur (requis, min 3 car.), mot de passe (requis, min 6 car.)
2. **Informations** — Prénom (requis), Nom (requis), Email (requis, format email)
3. **Confirmation** — Récapitulatif des données + bouton **Valider l'inscription**

**Contraintes** :
- Utiliser `StepperModule` (`primeng/stepper`), `ReactiveFormsModule`, `InputText`, `Button`. Pour le mot de passe, vous pouvez utiliser `Password` (`primeng/password`).
- Chaque étape doit avoir son propre `FormGroup`.
- Structure du stepper :
  ```html
  <p-stepper [value]="1" [linear]="true">
      <p-step-list>
          <p-step [value]="1">Compte</p-step>
          <p-step [value]="2">Informations</p-step>
          <p-step [value]="3">Confirmation</p-step>
      </p-step-list>
      <p-step-panels>
          <p-step-panel [value]="1">
              <ng-template #content let-activateCallback="activateCallback">
                  <!-- champs de l'étape 1 -->
                  <p-button label="Suivant" [disabled]="compteForm.invalid" (onClick)="activateCallback(2)" />
              </ng-template>
          </p-step-panel>
          ...
      </p-step-panels>
  </p-stepper>
  ```
- `[linear]="true"` empêche de **sauter** une étape en cliquant sur les en-têtes. En revanche, c'est **vous** qui décidez quand passer à l'étape suivante, en appelant `activateCallback(n)` : désactivez le bouton « Suivant » tant que le `FormGroup` de l'étape est invalide.
- L'étape 3 ne contient pas de formulaire, juste un affichage des valeurs des deux premiers `FormGroup`.

> 💡 `p-stepper` ne vérifie **pas** lui-même la validité des formulaires. Cette vérification est **explicite**, dans le template : c'est le `[disabled]="compteForm.invalid"` du bouton qui bloque le passage à l'étape suivante.

---

## Exercice 9 — Saisie de tags avec autocomplétion ⭐⭐⭐

**Contexte** : `p-autocomplete` en mode `multiple` fait deux choses à la fois. Il propose des suggestions pendant la frappe, et il affiche les valeurs déjà choisies sous forme de chips, **dans** le champ. Un seul composant suffit.

**Objectif** : Créer un champ de saisie qui propose des suggestions de compétences (autocomplétion).
Sélectionner une suggestion l'ajoute sous forme de **chip** dans le champ.
Un chip peut être supprimé en cliquant sur son bouton ✕.

**Liste de suggestions** :
```typescript
const competences = ['Angular', 'React', 'Vue', 'TypeScript', 'JavaScript',
                     'Node.js', 'Python', 'Docker', 'Git', 'SQL'];
```

**Contraintes** :
- Utiliser `AutoComplete` (`primeng/autocomplete`) avec `[multiple]="true"`, `[(ngModel)]` et `[suggestions]`.
- Filtrer les suggestions dans la méthode appelée par `(completeMethod)` : elle reçoit un `AutoCompleteCompleteEvent` dont la propriété `query` contient le texte saisi. Le filtrage ne doit pas tenir compte des majuscules.
- Ne pas proposer les compétences déjà sélectionnées.
- Bonus : ajouter `[dropdown]="true"` pour afficher toute la liste d'un clic.

**Affichage attendu** :
```
[ (Angular ✕) (TypeScript ✕) ang...      ]
                                Angular
                                React
```

---

## Exercice 10 — CRUD avec Dialog et Toast ⭐⭐⭐⭐

**Contexte** : Combiner `p-table`, le `DialogService` et le `MessageService` pour une expérience complète de gestion de données.

**Objectif** : Créer une interface de gestion d'une liste de contacts affichée dans un `p-table`.
L'utilisateur peut :
- **Ajouter** un contact via un bouton qui ouvre une fenêtre modale (`DialogService`) contenant un formulaire réactif (nom + email).
- **Supprimer** un contact en cliquant sur un bouton dans la ligne du tableau.
- Chaque action (ajout ou suppression) déclenche une **notification** `p-toast` avec un message de confirmation pendant 3 secondes.

**Contraintes** :
- Utiliser `TableModule`, `Button`, `Toast`, `InputText`, `ReactiveFormsModule`.
- Les services `DialogService` (`primeng/dynamicdialog`) et `MessageService` (`primeng/api`) ne sont **pas** fournis globalement : déclarez-les dans les `providers` du composant (sinon : erreur `NG0201: No provider found`) :
  ```typescript
  @Component({ providers: [DialogService, MessageService], ... })
  ```
- Placer `<p-toast />` une fois dans le template, puis afficher un message avec :
  ```typescript
  this.messageService.add({ severity: 'success', summary: 'Contact ajouté', detail: nom, life: 3000 });
  ```
- La fenêtre est un **composant séparé** (`ContactDialog`) ouvert par `this.dialogService.open(ContactDialog, { header: 'Nouveau contact', modal: true })`.
- Dans `ContactDialog`, injecter `DynamicDialogRef` et appeler `ref.close(contact)` pour renvoyer la donnée.
- Côté tableau, récupérer cette donnée avec `ref.onClose.subscribe(contact => ...)`. Attention : `open()` peut renvoyer `null`, et `contact` vaut `undefined` si l'utilisateur ferme la fenêtre sans valider.
- Le tableau se rafraîchit automatiquement après chaque opération : remplacez le tableau (`[...contacts, nouveau]`) plutôt que de le modifier avec `push`.
- Bonus : demander une confirmation avant la suppression avec `p-confirmdialog` et le `ConfirmationService` (le tableau des évènements du projet le fait : voir plus bas).

**Affichage attendu** :
```
[ + Ajouter un contact ]

Nom            Email                    Action
───────────────────────────────────────────────
Alice Martin   alice@example.com        [ 🗑 ]
Bob Dupont     bob@example.com          [ 🗑 ]

                         ┌──────────────────────────────┐
                         │ ✔ Contact ajouté              │
                         │   Clara Petit              ✕  │
                         └──────────────────────────────┘
```

> 💡 **Alternative plus simple** : pour une modale déclarée directement dans le template, PrimeNG propose aussi `<p-dialog [(visible)]="afficher" header="...">`. Le `DialogService` est préférable quand le contenu de la fenêtre est un composant réutilisable.

---

## Exemple complet dans le projet — les évènements avec PrimeNG

Le projet contient un TP complet branché sur le backend `Express-API-REST-Evenements` : un **formulaire d'ajout** et un **tableau d'évènements**. Il réutilise ce que vous avez vu dans les chapitres précédents (signals, `output()`, Reactive Forms, `HttpClient`, routing) et confie l'affichage à PrimeNG.

| Rôle | Fichiers (dans `src/app/`) | URL | Dans le menu |
|------|---------------------------|-----|--------------|
| Formulaire d'ajout | `components/evenement-form-primeng/` | `/evenementformprimeng` | Évènements › Ajout Evenement |
| Tableau (formulaire intégré) | `components/evenement-table-primeng/` | `/evenementsprimeng` | Évènements › Evenements Table |
| Accès à l'API | `services/evenement-service.ts` | — | — |
| Type des données | `model/IEvenement.ts` | — | — |
| Validateur « titre unique » | `validators/titre-evenement-unique-asyncvalidator.ts` | — | — |

> 🔎 **Point de comparaison** : la page `/evenements` (menu Évènements › Evenements bruts, composant `EvenementTableBrut`) affiche les mêmes données **sans aucune librairie**, avec un simple `@for` et le pipe `json`. Visitez les deux pages l'une après l'autre : le tri, la pagination, la mise en forme, l'indicateur de chargement et les messages, c'est PrimeNG qui les apporte.

### Lancer l'exemple

**1. Le backend.** Depuis le dossier racine de la formation (celui qui contient `angularProject/` et `BackEnd/`) :

```powershell
cd BackEnd/Express-API-REST-Evenements
npm run dev
```

Le service Angular appelle `http://localhost:3001/evenements` (constante `API_URL`, déclarée dans `services/auth-service.ts` et réutilisée par `evenement-service.ts`) : le backend doit donc écouter sur le port **3001**. Ce port est lu dans le fichier `.env` du backend (`PORT=3001`). Si vous créez ce fichier en copiant `.env.example`, pensez à changer la valeur, qui y vaut `3000`.

**2. L'application Angular.** Dans `angularProject/angulacte` : `ng serve`, puis ouvrez `http://localhost:4200/evenementsprimeng`.

**3. La connexion.** Les deux pages sont réservées aux utilisateurs connectés (`canActivate: [authGuard]`) : vous êtes d'abord redirigé vers `/login`. Connectez-vous avec le compte de démonstration du backend, `admin` / `admin123` (ou créez un compte sur `/register`) : vous revenez automatiquement sur le tableau. Le fonctionnement complet est décrit dans [13_Authentification_JWT.md](13_Authentification_JWT.md).

**Les requêtes envoyées :**

| Action | Requête envoyée | Le backend exige-t-il un token ? | Résultat dans le projet |
|--------|-----------------|----------------------------------|-------------------------|
| Afficher la liste | `GET /evenements` | non | ✅ |
| Vérifier qu'un titre est libre | `GET /evenements/exists/:titre` | non | ✅ |
| Ajouter un évènement | `POST /evenements` | **non** dans la version actuelle du backend | ✅ |
| Supprimer un évènement | `DELETE /evenements/:id` | **oui** (token JWT) | ✅ le token est ajouté par `authInterceptor` |

Ni le tableau ni `EvenementService` ne s'occupent du token : l'intercepteur `authInterceptor` ajoute l'en-tête `Authorization: Bearer <token>` à toute requête destinée à l'API (voir [12_HttpClient_Interceptors.md](12_HttpClient_Interceptors.md)). Vérifiez-le dans l'onglet **Réseau** de F12 en supprimant un évènement.

> **Tester la gestion d'erreur** : dans les outils de développement (F12 → **Application** → **Local Storage**), modifiez les derniers caractères de la valeur de `auth.token` (la **signature**, après le dernier point), puis rechargez la page (F5) pour que l'application relise le token. Angular, qui ne sait que **lire** le payload, vous croit toujours connecté. Supprimez un évènement : le serveur, lui, vérifie la signature et répond `401`. Le tableau affiche un toast rouge « Suppression impossible » avec le message du serveur, et l'intercepteur vous déconnecte et vous renvoie vers `/login`.

### Comment la page est branchée : du clic dans le menu à l'affichage

**① Le lien du menu.** La barre de navigation (`components/header-v2/`, détaillée dans la partie 4) est construite à partir d'un tableau de données. Les deux pages y figurent dans la rubrique « Évènements » de `header-v2.ts` :

```typescript
{
  label: 'Évènements',
  icon: 'pi pi-calendar',
  liens: [
    { label: 'Evenements bruts', route: '/evenements' },
    { label: 'Evenements Table', route: '/evenementsprimeng' },
    { label: 'Ajout Evenement', route: '/evenementformprimeng' },
  ],
},
```

**② La route** (`app.routes.ts`). Contrairement aux routes `bindings` ou `control-flow`, le composant n'est pas importé en haut du fichier : il est chargé à la demande avec `loadComponent`. La partie 3 ci-dessous explique pourquoi. `canActivate: [authGuard]` réserve la page aux utilisateurs connectés ([08_Guards.md](08_Guards.md)).

```typescript
{ path: 'evenementsprimeng', canActivate: [authGuard],
  loadComponent: () => import('./components/evenement-table-primeng/evenement-table-primeng')
                         .then(m => m.EvenementTablePrimeng) },
{ path: 'evenementformprimeng', canActivate: [authGuard],
  loadComponent: () => import('./components/evenement-form-primeng/evenement-form-primeng')
                         .then(m => m.EvenementFormPrimeng) },
```

**③ Le tableau démarre.** `ngOnInit()` appelle `loadEvenements()`, qui envoie `GET /evenements` par le service et range la réponse dans un signal. `<p-table>` se met alors à jour tout seul.

**④ Le formulaire est un composant enfant du tableau.** En haut de `evenement-table-primeng.html` :

```html
<cam-evenement-form-primeng (evenementAdded)="loadEvenements()"/>
```

Après une création réussie, le formulaire émet `evenementAdded`, et le tableau parent se recharge.

> Le **même** composant formulaire sert deux fois : seul, sur `/evenementformprimeng`, et intégré au tableau, sur `/evenementsprimeng`. Sur la page seule, personne n'écoute `(evenementAdded)` : l'émission est simplement ignorée.

### 1. Le formulaire — `evenement-form-primeng`

#### La classe : Angular d'abord, PrimeNG ensuite

Le `FormGroup`, ses validateurs (y compris le validateur asynchrone du titre), `onSubmit()` et l'`output()` ne doivent **rien** à PrimeNG : ce sont des outils d'Angular (`@angular/forms`, `@angular/core`).

> 🎯 **À retenir** : une librairie de composants ne change que l'**affichage**. La logique du formulaire (valeurs, règles de validation, envoi) reste du pur Angular, et serait identique avec n'importe quelle autre librairie, ou sans librairie du tout.

PrimeNG n'intervient qu'à deux endroits de la classe :

| Où | Code | Pourquoi |
|----|------|----------|
| `imports` | `InputTextModule`, `FloatLabelModule`, `IconFieldModule`, `InputIconModule`, `MessageModule`, `ButtonModule`, `ToastModule` | rendre les balises et directives PrimeNG utilisables dans le template |
| `providers` + `inject()` | `MessageService` | envoyer des notifications à `<p-toast>` |

#### Les notifications : `MessageService` + `<p-toast>`

```typescript
@Component({
  ...
  providers: [MessageService],
})
export class EvenementFormPrimeng {
  private messageService = inject(MessageService);
  ...
      next: (evenementCree) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Évènement créé',
          detail: `"${evenementCree.titre}" (id ${evenementCree.id})`,
          life: 3000,
        });
```

Le mécanisme repose sur deux pièces :

- **le service** (`MessageService`), dans lequel le code « pousse » des messages avec `add()` ;
- **la zone d'affichage** (`<p-toast position="top-right"/>`), placée une fois dans le template, qui affiche les messages reçus.

| Propriété de `add()` | Rôle |
|----------------------|------|
| `severity` | la couleur et l'icône : `'success'`, `'info'`, `'warn'`, `'error'`, `'secondary'`, `'contrast'` |
| `summary` | le titre, en gras |
| `detail` | le texte |
| `life` | la durée d'affichage, en millisecondes |

**Pourquoi `providers: [MessageService]` ?** PrimeNG ne fournit pas ce service au niveau de l'application (il n'est pas `providedIn: 'root'`). Sans cette ligne, Angular lève l'erreur `NG0201: No provider found for MessageService`. Le déclarer dans le composant a une conséquence intéressante : **chaque composant a son propre service, et son propre `<p-toast>`**. Sur `/evenementsprimeng`, deux `MessageService` cohabitent donc, celui du tableau et celui du formulaire. Chaque `<p-toast>` utilise le service le plus proche dans l'arbre des composants, donc chacun n'affiche que les messages de son composant : aucun message n'apparaît en double.

#### Le template, champ par champ

**Le titre :**

```html
<div class="champ">
    <p-floatlabel variant="on">
        <input pInputText id="titre" formControlName="titre" fluid
               [invalid]="estInvalide('titre')"/>
        <label for="titre">Titre</label>
    </p-floatlabel>

    @if (estInvalide('titre')) {
        @if (titreFC.hasError('required')) {
            <p-message severity="error" variant="simple" size="small">Le titre est obligatoire</p-message>
        } @else if (titreFC.hasError('minlength')) {
            <p-message severity="error" variant="simple" size="small">
                Titre de {{ titreFC.getError('minlength').requiredLength }} caractères minimum
                (actuellement {{ titreFC.getError('minlength').actualLength }}).
            </p-message>
        } @else if (titreFC.hasError('titreDejaPris')) {
            <p-message severity="error" variant="simple" size="small">Ce titre est déjà utilisé par un autre évènement</p-message>
        }
    } @else if (titreFC.pending) {
        <p-message severity="secondary" variant="simple" size="small">Vérification de la disponibilité du titre...</p-message>
    }
</div>
```

Décortiquons-le :

1. **`pInputText` est une directive**, posée sur un `<input>` natif. L'input reste un vrai `<input>` : `formControlName` fonctionne exactement comme sans PrimeNG. La directive ne fait qu'ajouter le style. L'attribut `fluid` (largeur 100 %) s'écrit sans valeur : PrimeNG convertit un attribut présent en `true`.
2. **`<p-floatlabel variant="on">`** affiche le libellé **dans** le champ ; quand le champ reçoit le focus ou contient du texte, le libellé remonte sur la bordure. Deux règles à respecter : le `<label>` se place **après** l'input, et son `for` doit valoir l'`id` de l'input. Les autres variantes sont `in` et `over`.
3. **`titreFC`** est une variable de template déclarée en haut du formulaire avec `@let titreFC = form.controls.titre;`. Elle évite de répéter `form.controls.titre` dans chaque condition.
4. **Une seule erreur à la fois** : grâce à la chaîne `@if / @else if`, on affiche l'erreur la plus importante d'abord (champ vide, puis trop court, puis déjà pris).
5. **`titreDejaPris`** est la clé renvoyée par le validateur asynchrone (`{ titreDejaPris: true }`, dans `titre-evenement-unique-asyncvalidator.ts`).
6. **`pending`** : pendant que le validateur asynchrone attend la réponse du serveur (400 ms d'anti-rebond, puis la requête HTTP), le contrôle n'est **ni valide ni invalide** : son statut vaut `PENDING`. `estInvalide('titre')` renvoie donc `false`, et c'est la branche `@else if (titreFC.pending)` qui affiche « Vérification… ».
7. **`<p-message>`** remplace un simple `<span>` d'erreur : `severity` donne la couleur, `variant="simple"` affiche le texte seul (sans encadré), `size="small"` réduit la police.

#### Quand afficher les erreurs ? La méthode `estInvalide()`

```typescript
estInvalide(nom: 'titre' | 'date' | 'email_organisateur'): boolean {
  const control = this.form.controls[nom];
  return control.invalid && (control.touched || control.dirty);
}
```

L'input `[invalid]` de `pInputText` ne fait **qu'appliquer un style** (bordure rouge, classe CSS `p-invalid`) quand on lui passe `true`. PrimeNG ne consulte pas l'état du `FormControl` : c'est à nous de décider **quand** un champ doit apparaître en erreur.

Sans précaution, le formulaire serait rouge dès l'ouverture de la page : les trois champs sont vides, donc `Validators.required` les rend invalides immédiatement. Le test `touched || dirty` attend que l'utilisateur ait agi :

- `dirty` : la valeur a été modifiée (au moins une frappe) ;
- `touched` : le champ a perdu le focus au moins une fois (l'utilisateur est entré dans le champ, puis en est sorti).

La même méthode sert à deux endroits : la bordure rouge (`[invalid]="estInvalide('titre')"`) et l'affichage des `<p-message>`. Après un envoi réussi, `this.form.reset()` remet tous les contrôles à l'état *pristine* et *untouched* : les erreurs disparaissent d'elles-mêmes.

#### La date et l'e-mail

**La date** n'utilise pas `p-floatlabel` : un champ `datetime-local` affiche toujours son gabarit `jj/mm/aaaa --:--`, qui chevaucherait le libellé flottant. On utilise donc un `<label>` classique, au-dessus du champ :

```html
<label for="date">Date et heure</label>
<input pInputText id="date" type="datetime-local" formControlName="date" fluid
       [invalid]="estInvalide('date')"/>
```

La valeur produite par ce champ (`"2026-12-08T18:30"`) est **exactement** le format attendu par le backend : aucune conversion n'est nécessaire. `<p-datepicker [showTime]="true">` serait plus joli, mais sa valeur est un objet `Date` qu'il faudrait reconvertir en texte avant l'envoi (c'est l'exercice 4 de la section « Exercices sur l'exemple »).

**L'e-mail** ajoute une icône dans le champ, avec `<p-iconfield>` et `<p-inputicon>` :

```html
<p-floatlabel variant="on">
    <p-iconfield>
        <p-inputicon class="pi pi-envelope"/>
        <input pInputText id="email" type="email" formControlName="email_organisateur" fluid
               [invalid]="estInvalide('email_organisateur')"/>
    </p-iconfield>
    <label for="email">E-mail de l'organisateur</label>
</p-floatlabel>
```

Observez l'emboîtement : `<p-iconfield>` regroupe l'icône et l'input ; `<p-floatlabel>` englobe le tout, et le `<label>` reste son **dernier** enfant.

> 💡 L'input porte `id="email"` mais `formControlName="email_organisateur"`. Ce sont deux liens **indépendants** : `for` / `id` relie le libellé à l'input (HTML), `formControlName` relie l'input au `FormControl` (Angular).

#### Le bouton d'envoi

```html
<p-button type="submit" label="Enregistrer" icon="pi pi-save" variant="outlined"
          [disabled]="form.invalid || form.pending"
          [loading]="form.pending"/>
```

| Propriété | Rôle |
|-----------|------|
| `type="submit"` | **indispensable** : `<p-button>` génère un `<button>` de type `"button"` par défaut, qui ne déclencherait pas `(ngSubmit)` |
| `label`, `icon` | le texte et l'icône (et non le contenu de la balise) |
| `variant="outlined"` | bouton à bordure, sans fond |
| `[disabled]` | bouton inactif tant que le formulaire est invalide **ou** en cours de vérification |
| `[loading]` | remplace l'icône par un spinner pendant la vérification asynchrone du titre |

### 2. Le tableau — `evenement-table-primeng`

#### La classe : trois signals, aucun branchement

```typescript
evenements = signal<IEvenement[]>([]);   // les données affichées
chargement = signal(false);              // true pendant la requête
error = signal('');                      // message si le backend ne répond pas
```

`<p-table>` reçoit **un simple tableau** : il trie et pagine lui-même les données qu'on lui donne. Il n'y a aucun objet intermédiaire, aucun `@ViewChild`, aucun `ngAfterViewInit` : tout se configure dans le template.

```typescript
loadEvenements(): void {
  this.chargement.set(true);
  this.evenementService.getAllEvenements$().subscribe({
    next: (evenements) => {
      this.evenements.set(evenements);
      this.error.set('');
      this.chargement.set(false);
    },
    error: (err: HttpErrorResponse) => {
      this.error.set(`Erreur du backend : ${err.message}`);
      this.chargement.set(false);
    },
  });
}
```

> Pourquoi remettre `chargement` à `false` dans **les deux** branches ? Si on l'oubliait dans `error`, le spinner de `<p-table [loading]>` tournerait indéfiniment dès que le backend est arrêté.

#### La balise `<p-table>` et ses propriétés

```html
<p-table [value]="evenements()"
         [paginator]="true" [rows]="5" [rowsPerPageOptions]="[5, 10, 20]"
         [showCurrentPageReport]="true"
         currentPageReportTemplate="{first} à {last} sur {totalRecords} évènements"
         sortField="date" [sortOrder]="1"
         [loading]="chargement()"
         stripedRows
         [tableStyle]="{ 'min-width': '50rem' }">
```

| Propriété | Rôle |
|-----------|------|
| `[value]="evenements()"` | les données. Les `()` lisent le signal : le tableau se met à jour à chaque `set()` |
| `[paginator]="true"` `[rows]="5"` | active la pagination, 5 lignes par page |
| `[rowsPerPageOptions]="[5, 10, 20]"` | liste déroulante pour changer le nombre de lignes par page |
| `[showCurrentPageReport]` + `currentPageReportTemplate` | affiche « 1 à 5 sur N évènements » : PrimeNG remplace `{first}`, `{last}` et `{totalRecords}` |
| `sortField="date"` `[sortOrder]="1"` | tri initial : par date, croissant (`-1` = décroissant) |
| `[loading]="chargement()"` | affiche un spinner par-dessus le tableau pendant la requête |
| `stripedRows` | une ligne sur deux grisée (attribut sans valeur = `true`) |
| `[tableStyle]` | style appliqué à l'élément `<table>` généré par PrimeNG |

#### Les trois templates : `#header`, `#body`, `#emptymessage`

PrimeNG décrit le tableau **ligne par ligne**, comme un `<table>` HTML ordinaire. On lui fournit des modèles (`<ng-template>`), qu'il reconnaît à leur nom de référence :

```html
<ng-template #header>
    <tr>
        <th pSortableColumn="titre">Titre <p-sorticon field="titre"/></th>
        <th pSortableColumn="date">Date <p-sorticon field="date"/></th>
        <th pSortableColumn="email_organisateur">Organisateur <p-sorticon field="email_organisateur"/></th>
        <th>Action</th>
    </tr>
</ng-template>

<ng-template #body let-evenement>
    <tr>
        <td>{{ evenement.titre }}</td>
        <td>{{ evenement.date | date:'dd/MM/yyyy HH:mm' }}</td>
        <td><a [href]="'mailto:' + evenement.email_organisateur">{{ evenement.email_organisateur }}</a></td>
        <td>
            <p-button icon="pi pi-trash" severity="danger" [text]="true" [rounded]="true"
                      ariaLabel="Supprimer"
                      (onClick)="deleteEvenement(evenement)"/>
        </td>
    </tr>
</ng-template>

<ng-template #emptymessage>
    <tr>
        <td colspan="4">Pas de données à afficher</td>
    </tr>
</ng-template>
```

- **`#header`** : la ligne d'en-tête, affichée une fois.
- **`pSortableColumn="titre"`** rend l'en-tête cliquable et trie sur la propriété `titre` ; **`<p-sorticon field="titre"/>`** affiche la flèche de tri. Les deux noms doivent être **exactement** ceux des propriétés de `IEvenement`, d'où `email_organisateur` en *snake_case*.
- **Tri des dates** : `date` est une chaîne ISO (`"2026-12-08T18:30"`). Comme elle va de l'unité la plus grande (l'année) à la plus petite (les minutes), avec un nombre fixe de chiffres, l'ordre alphabétique est aussi l'ordre chronologique : aucun code de tri n'est nécessaire.
- **`#body`** : le modèle d'**une** ligne, que PrimeNG répète pour chaque élément de la page courante. `let-evenement` reçoit l'objet de la ligne.
- **`#emptymessage`** : affiché quand `[value]` est un tableau vide. `colspan="4"` correspond aux 4 colonnes : la cellule occupe toute la largeur.

**Le bouton de suppression** n'a pas de texte, seulement une icône. `ariaLabel="Supprimer"` donne au bouton un nom lisible par les lecteurs d'écran. `[text]="true"` retire le fond, `[rounded]="true"` le rend rond, `severity="danger"` le colore en rouge. Enfin, on écoute `(onClick)`, l'*output* déclaré par le composant `<p-button>`.

**Le message d'erreur**, juste au-dessus du tableau :

```html
@if (error()) {
    <p-message severity="error" icon="pi pi-times-circle">{{ error() }}</p-message>
}
```

> Testez-le : arrêtez le backend, puis rechargez la page. Le message apparaît (« Erreur du backend : Http failure response for … 0 Unknown Error »), et le tableau affiche son `#emptymessage`.

#### La suppression : `ConfirmationService` + `MessageService`

Le tableau utilise **deux** services PrimeNG, déclarés ensemble :

```typescript
providers: [MessageService, ConfirmationService],
```

Et leurs **deux zones d'affichage**, placées une seule fois en haut du template :

```html
<p-toast position="top-right"/>
<p-confirmdialog/>
```

Le clic sur la corbeille appelle `deleteEvenement()` :

```typescript
deleteEvenement(evenement: IEvenement): void {
  this.confirmationService.confirm({
    header: 'Confirmation',
    message: `Voulez-vous supprimer l'évènement "${evenement.titre}" ?`,
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Supprimer',
    rejectLabel: 'Annuler',
    acceptButtonProps: { severity: 'danger' },
    rejectButtonProps: { severity: 'secondary', variant: 'outlined' },
    accept: () => this.supprimer(evenement),
  });
}
```

Suivons ce qui se passe, étape par étape :

1. `confirm()` transmet la demande au service ; `<p-confirmdialog>` l'affiche sous forme de fenêtre modale.
2. **`confirm()` rend la main immédiatement**, sans attendre la réponse de l'utilisateur. Une ligne écrite juste après l'appel s'exécuterait donc **avant** que l'utilisateur ait cliqué. C'est pourquoi la suppression est placée **dans** la fonction `accept`, et non après l'appel.
3. Si l'utilisateur clique sur « Supprimer », PrimeNG appelle `accept()`, donc `supprimer(evenement)`, qui envoie `DELETE /evenements/:id`. S'il clique sur « Annuler », rien ne se passe.
4. `acceptButtonProps` et `rejectButtonProps` acceptent les mêmes propriétés qu'un `<p-button>` (`severity`, `variant`…).

```typescript
private supprimer(evenement: IEvenement): void {
  this.evenementService.deleteEvenementById$(evenement.id).subscribe({
    next: (response) => {
      this.messageService.add({ severity: 'success', summary: 'Supprimé', detail: response.message, life: 3000 });
      this.loadEvenements();
    },
    error: (err: HttpErrorResponse) =>
      this.messageService.add({
        severity: 'error',
        summary: 'Suppression impossible',
        detail: err.error?.message ?? err.message,
        life: 4000,
      }),
  });
}
```

**`err.error?.message ?? err.message`** mérite une explication. `err.error` est le **corps** de la réponse d'erreur. Quand le serveur répond, ce corps vaut par exemple `{ message: "Token manquant (en-tête Authorization: Bearer <token>)" }` : c'est ce texte, plus parlant, qu'on affiche. Quand le serveur est injoignable, il n'y a pas de corps JSON : `err.error?.message` vaut `undefined`, et `??` se rabat sur `err.message`, le message technique d'Angular.

### 3. Le chargement différé des routes (*lazy loading*)

PrimeNG est volumineux. Si les composants PrimeNG étaient importés directement dans `app.routes.ts` (`component: EvenementTablePrimeng`, comme pour `bindings`), tout leur code serait téléchargé **au démarrage**, même par un utilisateur qui ne visite jamais les pages des évènements. Avec `loadComponent` (voir [05_Routing.md](05_Routing.md)), ce code n'est téléchargé qu'à la **première visite** de la page.

Voici ce que donne `ng build` sur le projet, dans les deux cas :

| Routes PrimeNG déclarées avec… | Bundle initial | Résultat |
|--------------------------------|----------------|----------|
| `component:` (import direct) | 1,43 Mo | ❌ `[ERROR] bundle initial exceeded maximum budget. Budget 1.00 MB was not met by 434.05 kB with a total of 1.43 MB.` : **le build échoue** |
| `loadComponent:` (version du projet) | 791,35 ko | ⚠️ `[WARNING]` (au-delà de 500 ko), mais le build réussit |

> La ligne `component:` a été mesurée avant l'ajout de la connexion (partie suivante) : le total serait aujourd'hui de quelques ko de plus, et le build échouerait toujours.

Et la sortie détaillée de la version du projet :

```
Initial chunk files | Names                   |  Raw size | Estimated transfer size
main-….js           | main                    | 776.43 kB |               176.58 kB
styles-….css        | styles                  |  14.93 kB |                 2.49 kB

                    | Initial total           | 791.35 kB |               179.07 kB

Lazy chunk files    | Names                   |  Raw size | Estimated transfer size
chunk-….js          | evenement-table-primeng | 536.62 kB |                84.94 kB
chunk-….js          | -                       |  62.60 kB |                 9.22 kB
chunk-….js          | -                       |  61.16 kB |                11.96 kB
chunk-….js          | -                       |  39.98 kB |                10.80 kB
chunk-….js          | register                |   4.84 kB |                 1.73 kB
chunk-….js          | login                   |   3.84 kB |                 1.55 kB
chunk-….js          | evenement-form-primeng  | 131 bytes |               131 bytes
```

Comment lire ce tableau :

- **Raw size** est la taille réelle des fichiers ; **Estimated transfer size** est une estimation de leur taille une fois compressés par le serveur, c'est-à-dire ce qui transite vraiment sur le réseau.
- **Initial chunk files** : ce que le navigateur télécharge au démarrage, quelle que soit la page.
- **Lazy chunk files** : les morceaux téléchargés à la demande. Le projet a **quatre** routes en `loadComponent` (`evenementsprimeng`, `evenementformprimeng`, `login`, `register`), mais le tableau compte **sept** morceaux :
  - les morceaux **nommés** portent le nom du fichier du composant. Chacun ne contient que ce que **sa** page est seule à utiliser : `p-table`, le paginator et la boîte de confirmation pour `evenement-table-primeng` (536 ko), le composant lui-même pour `login` et `register` (moins de 5 ko chacun) ;
  - les trois morceaux **sans nom** contiennent du code **commun** à plusieurs routes. Le *bundler* (esbuild) le met à part pour qu'il ne soit téléchargé qu'**une fois**, quelle que soit la page visitée en premier :

    | Morceau sans nom | Contenu | Utilisé par |
    |------------------|---------|-------------|
    | 62,60 ko | les modules PrimeNG des champs et des boutons (`pInputText`, `p-message`, `p-button`) | les quatre pages |
    | 61,16 ko | le formulaire `EvenementFormPrimeng`, les Reactive Forms, `p-floatlabel`, `p-iconfield`, `p-toast` | le tableau (qui contient le formulaire) et le formulaire seul |
    | 39,98 ko | les Signal Forms (`@angular/forms/signals`) | `login` et `register` |

  - `evenement-form-primeng` (131 octets) : il ne contient **qu'une ligne**, qui réexporte le formulaire depuis le morceau commun de 61 ko :
    ```javascript
    import{t as Kt}from"./chunk-DhGayYZt.js";import"./main-VG5X4RXB.js";import"./chunk-Bw2zoBdC.js";export{Kt as EvenementFormPrimeng};
    ```

En pratique, la première visite de `/evenementformprimeng` télécharge 131 octets, 61 ko et 62 ko. Si l'utilisateur va ensuite sur `/evenementsprimeng`, seuls les 536 ko du tableau manquent : les morceaux communs sont déjà là. De même, `/login` télécharge 3,84 ko + 40 ko de Signal Forms (+ les 62 ko PrimeNG s'ils ne sont pas encore chargés) ; `/register` n'ajoute ensuite que ses propres 4,84 ko. Vous pouvez le vérifier dans l'onglet **Réseau** de F12, filtre **JS**.

**Pourquoi le bundle initial dépasse-t-il encore 500 ko ?** Parce que certains éléments de PrimeNG doivent être prêts **dès le démarrage**, sur toutes les pages. Voici ce qu'on mesure en les ajoutant un par un :

| Contenu du bundle initial | Taille | Écart |
|---------------------------|--------|-------|
| Angular et les pages de l'application, sans PrimeNG (ancien `Header`) | 438,12 ko | — |
| + `providePrimeNG` et le thème Aura (`app.config.ts`) | 652,73 ko | + 214,61 ko |
| + la barre `<p-menubar>` de `HeaderV2` | 786,93 ko | + 134,20 ko |
| + la connexion : `AuthService`, intercepteur, guards, rubrique « Compte » (version actuelle) | 791,35 ko | + 4,42 ko |

La configuration et le thème sont lus au démarrage ; quant au header, il est affiché sur **toutes** les pages : ni l'un ni l'autre ne peut être chargé à la demande. Il en va de même pour l'`AuthService`, l'intercepteur et les guards : le header les utilise, et le `Router` exécute les guards **avant** de télécharger la page qu'ils protègent. On ne peut différer que ce qui n'est utilisé que sur certaines pages, comme le tableau, le formulaire ou les pages de connexion et d'inscription.

**Les seuils** viennent de la section `budgets` d'`angular.json` (configuration `production`) :

```json
{ "type": "initial", "maximumWarning": "500kB", "maximumError": "1MB" }
```

Au-delà de `maximumWarning`, `ng build` affiche un avertissement ; au-delà de `maximumError`, il **échoue**. Ces budgets ne sont vérifiés que par `ng build` (configuration `production`) : `ng serve` ne les contrôle pas. C'est pourquoi un dépassement peut passer inaperçu pendant le développement et n'apparaître qu'au moment de la mise en production.

> Les chiffres varient d'une version à l'autre : lancez `ng build` vous-même et lisez les deux tableaux, « Initial chunk files » et « Lazy chunk files ».

### 4. La barre de navigation responsive — `header-v2`

L'en-tête de l'application est le composant `HeaderV2` (`components/header-v2/`), construit avec `<p-menubar>`. L'ancien `Header` est conservé dans `components/header/` pour comparaison, mais `app.ts` et `app.html` utilisent désormais `<cam-header-v2>`.

| | `Header` (ancien) | `HeaderV2` |
|---|---|---|
| Liens | 12 balises `<a routerLink>` écrites dans le HTML | un **tableau de données** (`MenuItem[]`) que `<p-menubar>` transforme en menu |
| Organisation | tous au même niveau | 5 rubriques, chacune avec son sous-menu, dont « Compte » (connexion) |
| Sur petit écran | les liens débordent | sous 960 px de large, repli derrière un bouton ☰ |
| Page courante | `routerLinkActive="active"` + classe CSS | calculée dans un `computed()` |
| Ombre colorée | `box-shadow` + variable `--couleur-ombre` | **identique** |

#### Le template : une balise et un logo

```html
<header [style.--couleur-ombre]="preferenceService.couleurPreferee()">
    <p-menubar [model]="menu()" breakpoint="960px" ariaLabel="Navigation principale">
        <ng-template #start>
            <img src="/beard.svg" alt="logo" width="30" height="30">
        </ng-template>
    </p-menubar>
</header>
```

- **`[model]`** : tout le contenu du menu vient des données. Il n'y a aucun lien dans le HTML.
- **`breakpoint`** : la largeur d'écran **sous** laquelle la barre passe en mode mobile. En interne, PrimeNG surveille la condition `window.matchMedia('(max-width: 960px)')` : dès qu'elle devient vraie, les liens disparaissent et un bouton ☰ permet de les déplier en colonne. `960px` est la valeur par défaut ; elle est écrite ici pour la rendre visible. Pour tester, réduisez la largeur de la fenêtre, ou ouvrez les outils de développement (F12) en mode « appareil mobile ».
- **`#start`** : un contenu libre affiché **avant** les liens (ici, le logo). Il existe aussi **`#end`**, pour un contenu affiché **après** (recherche, bouton de connexion…).
- **`[style.--couleur-ombre]`** : exactement comme dans l'ancien header, la couleur préférée est placée dans une variable CSS, utilisée par l'ombre.

#### Le modèle : des données, pas du HTML

Dans `header-v2.ts`, le menu est d'abord décrit avec deux petits types maison, `Rubrique` et `Lien` (voir l'extrait de la rubrique « Évènements » au début de l'exemple) :

```typescript
interface Lien {
  label: string;
  route?: string;          // un lien mène à une route...
  action?: () => void;     // ... ou déclenche une action (la déconnexion)
  icon?: string;
}
```

Les quatre premières rubriques sont **fixes** : elles sont rangées dans le tableau `rubriques`. La cinquième, « Compte », **dépend de la connexion** : c'est un `computed()` qui lit l'`AuthService` (« Se connecter » et « Créer un compte » pour un visiteur, le nom de l'utilisateur et « Se déconnecter » une fois connecté). Son fonctionnement est détaillé dans [13_Authentification_JWT.md](13_Authentification_JWT.md), §9.

Un dernier `computed()` convertit le tout en `MenuItem`, le type attendu par `<p-menubar>` :

```typescript
menu = computed<MenuItem[]>(() => {
  const chemin = this.urlCourante().split(/[?#]/)[0];

  // La rubrique « Compte » est ajoutée en dernier : elle s'affiche à droite des autres.
  return [...this.rubriques, this.compte()].map((rubrique) => ({
    label: rubrique.label,
    icon: rubrique.icon,
    labelStyle: rubrique.liens.some((lien) => lien.route === chemin) ? GRAS : undefined,
    items: rubrique.liens.map((lien) => ({
      label: lien.label,
      icon: lien.icon,
      routerLink: lien.route,
      command: lien.action,
      labelStyle: lien.route === chemin ? GRAS : undefined,
    })),
  }));
});
```

Comme `menu` lit `this.compte()`, qui lit lui-même le signal du token de l'`AuthService`, le menu est **recalculé** à chaque connexion et à chaque déconnexion : aucune ligne de code ne « rafraîchit » la barre.

| Propriété du `MenuItem` | Rôle |
|-------------------------|------|
| `label` | le texte affiché |
| `icon` | l'icône, sous forme de classe PrimeIcons (`'pi pi-calendar'`) |
| `items` | les sous-entrées : leur **présence** fait de l'entrée un sous-menu |
| `routerLink` | la route. `<p-menubar>` génère lui-même le `<a [routerLink]>` |
| `command` | une fonction appelée au **clic**, à la place d'une route : ici, la déconnexion (`this.auth.logout()` puis retour à l'accueil) |
| `labelStyle` | un style appliqué au libellé : ici, le gras de la page courante |

> 🎯 **À retenir** : pour ajouter une page au menu, on ajoute **une ligne** dans le tableau `rubriques`, sans toucher au HTML. Pour une entrée qui **change** selon l'état de l'application (connecté ou non), on passe par un `computed()`.

#### Mettre en évidence la page courante

Il faut savoir, à chaque navigation, quelle est l'URL affichée. Le `Router` publie ses évènements dans un Observable, `router.events` ; on le convertit en signal :

```typescript
private urlCourante = toSignal(
  this.router.events.pipe(
    filter((evenement) => evenement instanceof NavigationEnd),
    map((evenement) => evenement.urlAfterRedirects),
  ),
  { initialValue: this.router.url },
);
```

- `filter(... instanceof NavigationEnd)` ne garde que les navigations **terminées**. Les autres évènements (début de navigation, résolution, erreur…) sont ignorés.
- `urlAfterRedirects` est l'URL **après** les redirections : `/` est redirigé vers `/textinterpolation`, et c'est cette dernière qu'on veut comparer aux routes du menu.
- `toSignal()` transforme l'Observable en signal ; `initialValue` est sa valeur tant qu'aucune navigation n'est terminée.

Comme `menu` est un `computed()` qui lit `urlCourante()`, il est **recalculé à chaque navigation** : le menu se redessine tout seul, avec le bon lien en gras. La **rubrique** qui contient la page courante passe aussi en gras : même menu replié, on voit dans quelle partie du site on se trouve.

> 💡 **Pourquoi pas une simple classe CSS ?** `<p-menubar>` ajoute bien la classe `p-menubar-item-link-active` au lien de la page courante, mais le thème Aura ne lui donne aucun style. Or ce lien est créé par le template **de PrimeNG**, pas par le nôtre. Les styles de `header-v2.scss` sont **encapsulés** : Angular les limite aux éléments de notre propre template, ils ne l'atteindraient donc pas (il faudrait `::ng-deep`, une syntaxe dépréciée). Passer par `labelStyle`, une propriété du `MenuItem`, contourne le problème : tout se décide dans les données.

#### Retirer la bordure de la barre : les *design tokens*

```scss
header {
    box-shadow: 0 4px 12px 0 var(--couleur-ombre);

    --p-menubar-border-color: transparent;
    --p-menubar-border-radius: 0;
}
```

Le thème Aura déclare ses réglages sous forme de **variables CSS globales** (sur `:root`), nommées `--p-<composant>-<réglage>`. La barre les utilise, par exemple `border: 1px solid var(--p-menubar-border-color)`. Or une variable CSS **s'hérite**, comme une couleur de texte. En la redéfinissant sur **notre** `<header>`, on la change pour la barre qu'il contient, et pour elle seule. Cette fois, pas de problème d'encapsulation : la règle porte sur `<header>`, qui appartient bien à notre template. On retire ainsi le cadre et les coins arrondis : comme dans l'ancien header, c'est l'ombre seule qui délimite la barre.

#### Tester un composant qui dépend de la largeur d'écran

Le test `header-v2.spec.ts` montre trois précautions :

1. **`provideRouter([...])`** : le menu crée des liens `routerLink`, qui ont besoin du `Router`. Sans lui : `NG0201: No provider found for ActivatedRoute`. C'est d'ailleurs pour cela que le test de l'ancien `Header` échoue.
2. **Simuler `window.matchMedia`** : les tests tournent dans *jsdom*, un « faux navigateur » qui n'implémente pas `matchMedia`. Sans précaution, `<p-menubar>` plante (`TypeError: window.matchMedia is not a function`). Le test le remplace donc, avant de créer le composant, par une version minimale qui répond toujours « écran large » (`matches: false`).

3. **Remplacer le backend** : le header injecte l'`AuthService`, qui utilise `HttpClient`. Le test ajoute donc `provideHttpClient()` et `provideHttpClientTesting()` : aucune requête ne part vers le vrai serveur, c'est le test qui fournit les réponses avec le `HttpTestingController`. Il vide aussi le `localStorage` avant chaque test, pour partir d'un état « déconnecté ».

Le test « met en gras la page courante » navigue vers `/evenementsprimeng`, puis vérifie que le lien et sa rubrique sont passés en gras : c'est la logique du `computed()` qui est testée, sans avoir à afficher la page. Le dernier test simule une connexion (`login$()` + une fausse réponse du serveur), vérifie que la rubrique « Compte » prend le nom de l'utilisateur, puis appelle directement la fonction `command` du lien « Se déconnecter » :

```typescript
deconnexion.command!({});
expect(compte().label).toBe('Compte');
```

### Exercices sur l'exemple

1. ⭐ Dans le formulaire, remplacez `estInvalide('titre')` par `form.controls.titre.invalid` (pour la bordure et pour les messages). Rechargez la page : que constatez-vous ? Expliquez pourquoi le test `touched || dirty` corrige le problème.
2. ⭐ Remplacez les `<p-button>` (dépréciés) par la directive `pButton` dans les deux composants. Pistes : `<button pButton ...>`, l'icône **dans** la balise (`<i class="pi pi-trash"></i>`), la propriété `iconOnly` pour un bouton sans texte, l'évènement natif `(click)` et l'attribut natif `aria-label`. Attention : sur la directive, `[loading]` est lui aussi déprécié. Affichez plutôt vous-même une icône `pi pi-spin pi-spinner` quand `form.pending` est vrai.
3. ⭐⭐ Ajoutez dans le tableau un champ de recherche globale. Pistes : `[globalFilterFields]="['titre', 'email_organisateur']"` sur `<p-table #dt>`, et un `<input pInputText (input)="dt.filterGlobal($any($event.target).value, 'contains')">` dans un `<ng-template #caption>`.
4. ⭐⭐⭐ Remplacez le champ `datetime-local` par `<p-datepicker formControlName="date" [showTime]="true">`. Le `FormControl` contient alors un `Date` : convertissez-le en `"AAAA-MM-JJTHH:mm"` dans `onSubmit()` avant l'appel au service (attention au fuseau horaire : `toISOString()` renvoie l'heure UTC).
5. ⭐⭐⭐ Ajoutez un bouton « Modifier » sur chaque ligne, qui ouvre le formulaire dans une fenêtre `DialogService` (voir l'exercice 10) et appelle `updateEvenement$()`.
6. ⭐⭐ Dans `header-v2.ts`, masquez la rubrique « Évènements » tant que l'utilisateur n'est pas connecté. Piste : dans le `computed()` `menu`, filtrez `this.rubriques` selon `this.auth.isLoggedIn()`. Connectez-vous puis déconnectez-vous : pourquoi la rubrique apparaît-elle et disparaît-elle **sans** code supplémentaire ? Tapez ensuite `/evenementsprimeng` dans la barre d'adresse en étant déconnecté : pourquoi masquer un lien ne **remplace pas** `authGuard` ? Adaptez enfin le test « range les liens en 5 rubriques ».
7. ⭐ Dans `header-v2.html`, ajoutez un `<ng-template #end>` qui affiche, à droite de la barre, une pastille ronde de la couleur préférée (`[style.background]="preferenceService.couleurPreferee()"`), à la place du paragraphe « Voici la valeur de préférence… ».
8. ⭐⭐ Changez `breakpoint` en `"1200px"`, puis en `"500px"`, et observez à quelle largeur la barre se replie. Mettez ensuite les 12 liens des quatre premières rubriques **à la racine** du menu, sans sous-menus (gardez la rubrique « Compte ») : à partir de quelle largeur la barre devient-elle illisible ? Concluez sur l'intérêt des sous-menus.

---

## Récapitulatif des composants couverts

| Exercice | Composants PrimeNG | Import |
|----------|--------------------|--------|
| 1 | `p-button` (raised, outlined, text, severity) | `primeng/button` |
| 2 | `p-slider`, PrimeIcons | `primeng/slider` |
| 3 | `p-checkbox` (`binary`) | `primeng/checkbox` |
| 4 | `p-selectbutton` (`multiple`), `p-chip` | `primeng/selectbutton`, `primeng/chip` |
| 5 | `p-tabs`, `pInputText`, `p-floatlabel` | `primeng/tabs`, `primeng/inputtext`, `primeng/floatlabel` |
| 6 | `p-accordion` (`multiple`, `value`) | `primeng/accordion` |
| 7 | `p-table`, `pSortableColumn`, `p-sorticon` | `primeng/table` |
| 8 | `p-stepper` (linear), `ReactiveFormsModule` | `primeng/stepper` |
| 9 | `p-autocomplete` (`multiple`) | `primeng/autocomplete` |
| 10 | `DialogService`, `MessageService`, `p-toast`, `p-table` | `primeng/dynamicdialog`, `primeng/api`, `primeng/toast`, `primeng/table` |
| Exemple évènements | `pInputText`, `p-floatlabel`, `p-iconfield`, `p-inputicon`, `p-message`, `p-button`, `p-toast`, `p-table` (paginator), `p-sorticon`, `p-confirmdialog`, `MessageService`, `ConfirmationService` | voir les `imports` de `evenement-form-primeng.ts` et `evenement-table-primeng.ts` |
| Exemple navigation | `p-menubar` (`model`, `breakpoint`, `#start`), `MenuItem` (`routerLink`, `command`) | `primeng/menubar`, `primeng/api` |
| Exemple connexion | `pInputText`, `p-message`, `p-button`, avec les Signal Forms | voir les `imports` de `login.ts` et `register.ts` |

### Ce qu'il faut retenir

| Notion | Avec PrimeNG |
|--------|--------------|
| Licence | PrimeUI License : clé obligatoire (gratuite sous conditions), sinon bandeau d'avertissement sur toute l'application |
| Configuration | `providePrimeNG()` dans `app.config.ts`. Le thème est un **objet TypeScript** (`preset: Aura`) appliqué à l'exécution |
| Icônes | `primeicons.css` déclaré dans `angular.json`, puis classes `pi pi-...` |
| Services | `MessageService`, `ConfirmationService`, `DialogService` ne sont **pas** globaux : on les déclare dans les `providers` du composant, et on place leur zone d'affichage (`<p-toast>`, `<p-confirmdialog>`) dans son template |
| Formulaires | les formulaires d'Angular sont inchangés : PrimeNG ne fait que l'affichage. Avec les Reactive Forms, l'état d'erreur se pilote à la main (`[invalid]` + `estInvalide()`). Avec les Signal Forms, `[formField]` transmet lui-même `invalid` à `pInputText` : ajouter `[invalid]` provoque l'erreur NG8022 (voir [09_Signal_Forms.md](09_Signal_Forms.md)) |
| Tableaux | `p-table` reçoit un simple tableau. Tri, pagination et ligne vide se déclarent dans le template (`pSortableColumn`, `[paginator]`, `#emptymessage`) |
| Évènements | `(onClick)` sur `<p-button>`, ou `(click)` natif avec la directive `pButton` (recommandée depuis PrimeNG 22) |
| Navigation | `<p-menubar [model]>` : le menu est décrit par des données (`MenuItem[]`), et se replie automatiquement sous `breakpoint` |
| Personnalisation | redéfinir une variable du thème (`--p-menubar-border-color`…) sur un élément de son propre template, sans `::ng-deep` |
| Performance | PrimeNG est volumineux : chargez ses pages avec `loadComponent` et surveillez les budgets de `ng build` |
