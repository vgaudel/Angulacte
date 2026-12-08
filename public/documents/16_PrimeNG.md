# Exercices — PrimeNG Components


---

## ⚠️ Avant de commencer — la licence de PrimeNG

Depuis ses dernières versions, PrimeNG **n'est plus sous licence MIT**. Il est distribué sous la **PrimeUI License** :

| Licence | Pour qui ? | Prix |
|---------|------------|------|
| **Community** | particuliers, **étudiants**, associations, projets open source non commerciaux, et organisations de **moins de 10 employés / 5 développeurs / 1 M$ de chiffre d'affaires** | gratuite (renouvellement annuel) |
| **Commercial** | toutes les autres organisations | payante, par développeur |

Dans les deux cas, une **clé de licence** est nécessaire. Elle s'obtient sur [primeui.dev/licenses](https://primeui.dev/licenses) et se déclare dans la configuration (voir ci-dessous). **Sans clé valide, un bandeau d'avertissement s'affiche** en bas à droite de l'application.

> Vérifiez votre éligibilité **avant** d'utiliser PrimeNG dans un projet professionnel. Angular Material, lui, reste sous licence MIT (libre et gratuit pour tous).

---

## Rappel rapide — installer et configurer PrimeNG

### 1. Installer les paquets

```powershell
npm install primeng @primeuix/themes primeicons
```

| Paquet | Rôle |
|--------|------|
| `primeng` | les composants |
| `@primeuix/themes` | les thèmes prêts à l'emploi (`Aura`, `Lara`, `Nora`, `Material`) |
| `primeicons` | la police d'icônes `pi pi-...` |

### 2. Déclarer PrimeNG dans `app.config.ts`

```typescript
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';

export const appConfig: ApplicationConfig = {
  providers: [
    // ...
    providePrimeNG({
      theme: { preset: Aura },
      license: 'VOTRE-CLE-DE-LICENCE',
    }),
  ],
};
```

> **Différence avec Material** : avec Material, le thème est compilé en SCSS (`mat.theme()` dans `styles.scss`). Avec PrimeNG, le thème est un **objet TypeScript** injecté à l'exécution : on peut en changer sans recompiler les styles.

### 3. Charger les icônes dans `styles.scss`

```scss
@import "primeicons/primeicons.css";
```

Une icône s'affiche alors avec `<i class="pi pi-sun"></i>`. La liste complète est sur [primeng.dev/icons](https://primeng.dev/icons).

### 4. Importer un composant

Comme avec Material, chaque composant s'importe dans le tableau `imports` du composant standalone. PrimeNG exporte directement les **classes standalone** :

```typescript
import { Button } from 'primeng/button';
import { Slider } from 'primeng/slider';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [Button, Slider, FormsModule],
  ...
})
```

> Les composants de saisie PrimeNG (`p-slider`, `p-checkbox`, `p-autocomplete`…) fonctionnent avec `[(ngModel)]` **et** avec les Reactive Forms (`formControlName`).

Tous les composants sont documentés, avec des démos, sur [primeng.dev](https://primeng.dev).

### Material ↔ PrimeNG : correspondance des composants

| Besoin | Angular Material | PrimeNG |
|--------|------------------|---------|
| Bouton | `mat-button` (directive sur `<button>`) | `<p-button>` (composant) |
| Champ texte | `mat-form-field` + `matInput` | `pInputText` (+ `p-floatlabel`) |
| Curseur | `mat-slider` | `p-slider` |
| Case à cocher | `mat-checkbox` | `p-checkbox` |
| Tags sélectionnables | `mat-chip-listbox` | `p-selectbutton` |
| Onglets | `mat-tab-group` | `p-tabs` |
| Accordéon | `mat-expansion-panel` | `p-accordion` |
| Tableau | `mat-table` + `MatTableDataSource` | `p-table` |
| Étapes | `mat-stepper` | `p-stepper` |
| Autocomplétion | `mat-autocomplete` + `mat-chip-grid` | `p-autocomplete [multiple]="true"` |
| Fenêtre modale | `MatDialog` | `DialogService` (ou `p-dialog`) |
| Notification | `MatSnackBar` | `MessageService` + `p-toast` |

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

> 💡 Avec PrimeNG, on écrit `<p-button label="Cliquer" />` : le texte passe par la propriété `label`, et non par le contenu de la balise.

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

**Contexte** : PrimeNG n'a pas de « chip sélectionnable » comme Material : le `p-chip` sert uniquement à **afficher** un tag. Pour une sélection multiple sous forme de boutons-tags, on utilise **`p-selectbutton`** en mode `multiple`.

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
- Pour les champs : `<input pInputText>` (`InputText`, `primeng/inputtext`), avec un libellé flottant `p-floatlabel` (`FloatLabel`, `primeng/floatlabel`).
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

> 💡 **Comparez avec Material** : là où Material demande un booléen `expanded` par panneau, PrimeNG centralise l'état dans **une seule** valeur portée par l'accordéon.

---

## Exercice 7 — Tableau de données triable ⭐⭐⭐

**Contexte** : `p-table` est le composant PrimeNG pour afficher des données tabulaires. Le tri, la pagination et le filtrage sont **intégrés** : pas besoin d'équivalent à `MatTableDataSource`.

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

> 💡 **Comparez avec Material** : pas de `@ViewChild(MatSort)` ni de `ngAfterViewInit`. Le tri est activé par la directive `pSortableColumn`.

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

> 💡 **Comparez avec Material** : `mat-stepper` vérifie lui-même la validité via `[stepControl]`. Avec PrimeNG, cette vérification est **explicite** dans le template.

---

## Exercice 9 — Saisie de tags avec autocomplétion ⭐⭐⭐

**Contexte** : avec Material, il faut combiner `mat-autocomplete` et `mat-chip-grid`. Avec PrimeNG, **un seul** composant suffit : `p-autocomplete` en mode `multiple` affiche directement les valeurs choisies sous forme de chips.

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
- Les services `DialogService` (`primeng/dynamicdialog`) et `MessageService` (`primeng/api`) ne sont **pas** fournis globalement : déclarez-les dans les `providers` du composant :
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
- Bonus : demander une confirmation avant la suppression avec `p-confirmdialog` et le `ConfirmationService`.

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

## Exemple complet dans le projet — les évènements, Material vs PrimeNG

Le projet contient **deux versions du même TP** : un formulaire d'ajout et un tableau d'évènements, branchés sur le backend `Express-API-REST-Evenements`. L'une utilise Material, l'autre PrimeNG. Elles font **exactement la même chose** : c'est l'occasion idéale de comparer les deux librairies ligne à ligne.

| | Version Material | Version PrimeNG |
|---|---|---|
| Formulaire | `components/evenement-form-http/` | `components/evenement-form-primeng/` |
| Tableau | `components/evenement-table-http/` | `components/evenement-table-primeng/` |
| URL | `/evenementshttp`, `/evenementformhttp` | `/evenementsprimeng`, `/evenementformprimeng` |
| Menu | EvènementsHttp, AjoutEvènement | EvènementsPrimeNG, AjoutEvènementPrimeNG |

> **Pour les tester** : lancez le backend (`cd backEnd/Express-API-REST-Evenements` puis `npm run dev`) et l'application (`ng serve`). La lecture est publique ; l'ajout et la suppression exigent d'être connecté (`admin` / `admin123`).

### Ce que le projet a dû configurer

Les étapes de la section « Rappel rapide » ont été appliquées, avec deux variantes :

- les icônes sont chargées dans `angular.json` (`"styles": ["node_modules/primeicons/primeicons.css", "src/styles.scss"]`) plutôt que par un `@import` Sass, désormais déprécié ;
- dans `app.config.ts`, le mode sombre de PrimeNG n'est activé que par une classe CSS, pour ne pas basculer en sombre alors que le reste de l'application (Material) est en clair :

  ```typescript
  providePrimeNG({
    theme: { preset: Aura, options: { darkModeSelector: '.app-dark' } },
  })
  ```

> ⚠️ **Le bandeau de licence concerne toute l'application.** `providePrimeNG` vérifie la clé **au démarrage** : sans clé, le bandeau s'affiche sur toutes les pages, y compris celles qui n'utilisent que Material.

### 1. Le formulaire : la classe TypeScript ne change (presque) pas

Ouvrez côte à côte `evenement-form-http.ts` et `evenement-form-primeng.ts`. Le `FormGroup`, les validateurs (y compris le validateur asynchrone du titre), `onSubmit()` et l'`output()` sont **identiques**.

> 🎯 **À retenir** : les Reactive Forms sont fournis par **Angular** (`@angular/forms`), pas par la librairie graphique. Changer de librairie ne change que le **template** et la façon d'afficher les messages.

Seules trois choses diffèrent dans la classe :

| | Material | PrimeNG |
|---|---|---|
| Imports | `MatFormFieldModule`, `MatInputModule`, `MatButtonModule`… | `InputTextModule`, `FloatLabelModule`, `MessageModule`, `ButtonModule`, `ToastModule`… |
| Notification | `inject(MatSnackBar)` puis `snackbar.open(texte, '', { duration })` | `providers: [MessageService]`, puis `messageService.add({ severity, summary, detail, life })` et `<p-toast/>` dans le template |
| Affichage des erreurs | automatique | méthode `estInvalide()` écrite à la main (voir ci-dessous) |

#### Le template, champ par champ

```html
<!-- Material -->
<mat-form-field appearance="outline">
  <mat-label>Titre</mat-label>
  <input matInput formControlName="titre">
  @if (titreFC?.hasError('required')) {
    <mat-error>Le titre est obligatoire</mat-error>
  }
</mat-form-field>
```

```html
<!-- PrimeNG -->
<p-floatlabel variant="on">
  <input pInputText id="titre" formControlName="titre" fluid
         [invalid]="estInvalide('titre')"/>
  <label for="titre">Titre</label>
</p-floatlabel>
@if (estInvalide('titre')) {
  @if (titreFC.hasError('required')) {
    <p-message severity="error" variant="simple" size="small">Le titre est obligatoire</p-message>
  }
}
```

Trois différences à observer :

1. **L'ordre du libellé** : dans `p-floatlabel`, le `<label>` vient **après** l'input, et son `for` doit correspondre à l'`id` de l'input.
2. **Le moment où l'erreur apparaît** : `mat-error` ne s'affiche qu'une fois le champ touché, **automatiquement**. PrimeNG ne décide rien : sans précaution, les erreurs seraient visibles dès l'ouverture de la page. D'où la méthode :
   ```typescript
   estInvalide(nom: 'titre' | 'date' | 'email_organisateur'): boolean {
     const control = this.form.controls[nom];
     return control.invalid && (control.touched || control.dirty);
   }
   ```
   utilisée à la fois pour la bordure rouge (`[invalid]`) et pour afficher les `<p-message>`.
3. **Le bouton** : `<p-button type="submit" ...>`. Sans `type="submit"`, le clic ne déclencherait pas `(ngSubmit)`. L'attribut `[loading]="form.pending"` affiche un spinner pendant la vérification asynchrone du titre.

> 📅 **Et la date ?** Le champ reste un `<input pInputText type="datetime-local">` natif, dont la valeur (`"2026-12-08T18:30"`) est exactement le format attendu par le backend. `<p-datepicker [showTime]="true">` serait plus joli, mais sa valeur est un objet `Date` qu'il faudrait reconvertir en texte avant l'envoi.

### 2. Le tableau : moins de TypeScript, plus de HTML

| Material (`evenement-table-http`) | PrimeNG (`evenement-table-primeng`) |
|---|---|
| `dataSource = new MatTableDataSource<IEvenement>([])` | `evenements = signal<IEvenement[]>([])` : un simple tableau |
| `@ViewChild(MatSort)` + `@ViewChild(MatPaginator)` | rien |
| `ngAfterViewInit()` pour brancher tri et pagination | rien : tout est déclaré dans le template |
| `matColumnDef` : description **colonne par colonne** | `#header` / `#body` : description **ligne par ligne**, comme un `<table>` HTML |
| `mat-sort-header` | `pSortableColumn="titre"` + `<p-sorticon field="titre"/>` |
| `<mat-paginator [pageSizeOptions]="[5, 10, 20]">` | `[paginator]="true" [rows]="5" [rowsPerPageOptions]="[5, 10, 20]"` |
| `*matNoDataRow` | `<ng-template #emptymessage>` |
| `(click)` | `(onClick)` sur `<p-button>` |
| `confirm()` du navigateur | `ConfirmationService` + `<p-confirmdialog/>` |

```html
<p-table [value]="evenements()"
         [paginator]="true" [rows]="5" [rowsPerPageOptions]="[5, 10, 20]"
         sortField="date" [sortOrder]="1"
         [loading]="chargement()" stripedRows>

  <ng-template #header>
    <tr>
      <th pSortableColumn="titre">Titre <p-sorticon field="titre"/></th>
      ...
    </tr>
  </ng-template>

  <ng-template #body let-evenement>
    <tr>
      <td>{{ evenement.titre }}</td>
      ...
    </tr>
  </ng-template>
</p-table>
```

La confirmation de suppression montre un **schéma courant avec PrimeNG** : on passe au service une fonction `accept`, exécutée seulement si l'utilisateur valide.

```typescript
this.confirmationService.confirm({
  header: 'Confirmation',
  message: `Voulez-vous supprimer l'évènement "${evenement.titre}" ?`,
  acceptLabel: 'Supprimer',
  rejectLabel: 'Annuler',
  acceptButtonProps: { severity: 'danger' },
  accept: () => this.supprimer(evenement),
});
```

> Contrairement à `confirm()`, cet appel **ne bloque pas** le code : la ligne suivante s'exécute immédiatement. C'est pourquoi la suppression est placée **dans** `accept`, et non après l'appel.

### 3. Le chargement différé des routes

PrimeNG est volumineux. Pour ne pas alourdir le démarrage de l'application, les deux routes PrimeNG utilisent `loadComponent` (voir [15_Routing.md](15_Routing.md)) :

```typescript
{ path: 'evenementsprimeng',
  loadComponent: () => import('./components/evenement-table-primeng/evenement-table-primeng')
                         .then(m => m.EvenementTablePrimeng) },
```

Résultat visible dans la sortie de `ng build` : le tableau PrimeNG part dans un **fichier séparé** (« Lazy chunk files », environ 560 ko), téléchargé seulement à la première visite de la page.

La configuration `providePrimeNG` et le thème Aura, eux, restent dans le bundle initial, car ils doivent être prêts dès le démarrage. Ils ajoutent environ 200 ko : le budget d'erreur du bundle initial a donc été relevé de 1 Mo à 1,5 Mo dans `angular.json` (section `budgets`).

### Exercices sur l'exemple

1. ⭐ Dans le formulaire PrimeNG, supprimez `estInvalide()` et utilisez directement `form.controls.titre.invalid`. Rechargez la page : que constatez-vous ? Pourquoi Material n'a-t-il pas ce problème ?
2. ⭐⭐ Ajoutez dans le tableau PrimeNG un champ de recherche globale. Pistes : `[globalFilterFields]="['titre', 'email_organisateur']"` sur `<p-table #dt>`, et un `<input pInputText (input)="dt.filterGlobal($any($event.target).value, 'contains')">` dans un `<ng-template #caption>`.
3. ⭐⭐⭐ Remplacez le champ `datetime-local` par `<p-datepicker formControlName="date" [showTime]="true">`. Le `FormControl` contient alors un `Date` : convertissez-le en `"AAAA-MM-JJTHH:mm"` dans `onSubmit()` avant l'appel au service (attention au fuseau horaire : `toISOString()` renvoie l'heure UTC).
4. ⭐⭐⭐ Ajoutez un bouton « Modifier » sur chaque ligne, qui ouvre le formulaire dans une fenêtre `DialogService` (voir l'exercice 10) et appelle `updateEvenement$()`.

---

## Récapitulatif des composants couverts

| Exercice | Composants PrimeNG | Équivalent Material |
|----------|--------------------|---------------------|
| 1 | `p-button` (raised, outlined, text, severity) | `mat-button` (4 variantes) |
| 2 | `p-slider`, PrimeIcons | `mat-slider`, `mat-icon` |
| 3 | `p-checkbox` (`binary`) | `mat-checkbox` |
| 4 | `p-selectbutton` (`multiple`), `p-chip` | `mat-chip`, `mat-chip-set` |
| 5 | `p-tabs`, `pInputText`, `p-floatlabel` | `mat-tab-group`, `mat-form-field`, `matInput` |
| 6 | `p-accordion` (`multiple`, `value`) | `mat-expansion-panel` |
| 7 | `p-table`, `pSortableColumn`, `p-sorticon` | `mat-table`, `MatSort`, `MatTableDataSource` |
| 8 | `p-stepper` (linear), `ReactiveFormsModule` | `mat-stepper` (linear) |
| 9 | `p-autocomplete` (`multiple`) | `mat-autocomplete`, `mat-chip-grid` |
| 10 | `DialogService`, `MessageService`, `p-toast`, `p-table` | `MatDialog`, `MatSnackBar`, `mat-table` |
| Exemple évènements | `pInputText`, `p-floatlabel`, `p-message`, `p-table` (paginator), `ConfirmationService`, `p-confirmdialog` | `mat-form-field`, `mat-error`, `mat-table`, `MatPaginator`, `confirm()` |

### Ce qu'il faut retenir de la comparaison

| | Angular Material | PrimeNG |
|---|---|---|
| Licence | MIT, gratuite pour tous | PrimeUI License : clé obligatoire, gratuite sous conditions |
| Éditeur | équipe Angular (Google) | PrimeTek |
| Nombre de composants | ~35, centrés sur Material Design | 90+, dont des composants « métier » (éditeur, graphiques, arbre, organigramme…) |
| Thème | SCSS compilé (`mat.theme()`) | objet TypeScript à l'exécution (`providePrimeNG`) |
| Tableau | à assembler (`MatTableDataSource`, `MatSort`, `MatPaginator`) | tout intégré dans `p-table` |
| Philosophie | briques minimales et accessibles, que l'on combine | composants riches, configurés par des propriétés |
