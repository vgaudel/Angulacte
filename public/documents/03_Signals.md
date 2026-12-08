# Exercices — Signals & Computed Signals en Angular

> **Prérequis** : Angular 22, notions de base sur les composants.  
> **Objectif** : Maîtriser `signal()`, `.set()`, `.update()`, `computed()` et `effect()`.
>
> **Dans angulacte** : démonstrations commentées sur la page `/signals` (menu **Les bases > Signals**), exercices sur `/exos-signals` (menu **Exercices > ExosSignals**). Voir la dernière partie de ce document.

---

## Rappel rapide

```typescript
import { signal, computed, effect } from '@angular/core';

// Créer un signal
const count = signal(0);

// Lire la valeur (toujours avec ())
console.log(count()); // 0

// Modifier
count.set(5);
count.update(v => v + 1);

// Valeur dérivée automatique
const double = computed(() => count() * 2);

// Effet de bord
effect(() => console.log('count vaut', count()));
```

---

## Exercice 1 — Compteur simple ⭐

**Contexte** : Le classique des classiques.

**Objectif** : Créer un composant avec un signal `compteur` initialisé à `0`.  
Afficher la valeur et proposer deux boutons : **+1** et **−1**.

**Contraintes** :
- Utiliser `.update()` pour modifier le signal.
- Le compteur ne doit pas passer en dessous de 0.

**Template attendu** :
```
Compteur : 3
[ − ] [ + ]
```

---

## Exercice 2 — Signal texte et affichage en temps réel ⭐

**Objectif** : Créer un signal `prenom` de type `string`.  
Relier un `<input>` à ce signal avec `[(ngModel)]` et afficher en temps réel :

```
Bonjour, Marie !
```

**Contraintes** :
- Si le champ est vide, afficher : `Bonjour, inconnu !`

> **Piège** : avec un signal, on écrit `[(ngModel)]="prenom"`, **sans** parenthèses. Angular lit et écrit lui-même dans le signal. `[(ngModel)]="prenom()"` ne compile pas : on ne peut pas écrire dans le résultat d'un appel de fonction. N'oubliez pas `FormsModule` dans les `imports`.

---

## Exercice 3 — Computed : surface d'un rectangle ⭐⭐

**Objectif** : Créer deux signals `largeur` et `hauteur` (nombres).  
Ajouter deux inputs de type `number` pour les modifier.  
Afficher la surface calculée automatiquement avec `computed()`.

**Formula** : `surface = largeur × hauteur`

**Affichage attendu** :
```
Largeur : 5   Hauteur : 3
Surface : 15 m²
```

---

## Exercice 4 — Toggle booléen ⭐

**Objectif** : Créer un signal `estVisible` de type `boolean`.  
Un bouton doit alterner entre afficher et masquer un message.  
Le texte du bouton doit changer en conséquence.

**Affichage** :
```
[ Masquer ]
👋 Ce message est visible !
```

---

## Exercice 5 — Computed : Moyenne scolaire ⭐⭐

**Objectif** : Créer trois signals `noteMath`, `noteFrancais`, `noteHistoire` (notes sur 20).  
Calculer la **moyenne** avec `computed()` et afficher la **mention** correspondante.

**Règle des mentions** :

| Moyenne | Mention |
|---------|---------|
| < 8 | Insuffisant ❌ |
| 8 – 9.9 | Passable 😐 |
| 10 – 11.9 | Assez bien 🙂 |
| 12 – 13.9 | Bien 👍 |
| ≥ 14 | Très bien ⭐ |

**Affichage attendu** :
```
Math : [15]   Français : [12]   Histoire : [10]
Moyenne : 12.33 / 20
Mention : Bien 👍
```

---

## Exercice 6 — Liste de tâches (Todo) ⭐⭐

**Objectif** : Gérer une liste de tâches avec des signals.

**Fonctionnalités** :
1. Un signal `taches` contenant un tableau de strings.
2. Un input pour saisir une nouvelle tâche.
3. Un bouton **Ajouter** qui appelle `.update()` pour pousser dans le tableau.
4. Un `computed()` `nbTaches` qui affiche le nombre de tâches.

**Affichage** :
```
[ Faire les courses        ] [Ajouter]
Nombre de tâches : 3
• Faire les courses
• Appeler le médecin
• Lire un livre
```

---

## Exercice 7 — Computed chaîné ⭐⭐⭐

**Objectif** : Partir d'un signal `temperature` en Celsius.  
Créer deux `computed()` chaînés :
- `fahrenheit = computed()` → conversion en °F
- `description = computed()` → basé sur `fahrenheit()`, retourner `'Froid'`, `'Tiède'` ou `'Chaud'`

**Règle** :
- < 50°F → Froid
- 50–77°F → Tiède  
- > 77°F → Chaud

---

## Exercice 8 — Effect : historique des valeurs ⭐⭐⭐

**Objectif** : Créer un signal `mot` (string).  
Utiliser `effect()` dans le constructeur pour pousser chaque nouvelle valeur dans un tableau `historique` (tableau classique, pas un signal).  
Afficher l'historique sous le champ.

**Point pédagogique** : `effect()` s'exécute automatiquement à chaque changement du signal qu'il lit.


---

## Exercice 9 — Panier minimal ⭐⭐⭐

**Objectif** : Créer un mini panier avec un signal `quantite` (nombre entier ≥ 0) et un signal `prixUnitaire`.

Afficher avec `computed()` :
- Le **sous-total** (`quantite × prixUnitaire`)
- La **TVA** (20% du sous-total)
- Le **total TTC** (sous-total + TVA)

Utiliser le pipe `currency:'EUR'` dans le template.


---

## Exercice 10 — Filtre de liste ⭐⭐⭐

**Objectif** : Créer un signal `recherche` (string) et un signal `produits` contenant une liste de noms.  
Ajouter un `computed()` `produitsFiltres` qui retourne uniquement les produits dont le nom contient la valeur du signal `recherche` (insensible à la casse).

**Données de départ** :
```typescript
produits = signal(['Pomme', 'Poire', 'Fraise', 'Mangue', 'Pastèque', 'Papaye']);
```

**Affichage** :
```
[ po            ]
• Pomme
• Poire
```


## Récapitulatif des concepts couverts

| Exercice | Concepts |
|----------|----------|
| 1 | `signal()`, `.update()` |
| 2 | `signal()`, `.set()`, binding input |
| 3 | `computed()` à deux sources |
| 4 | signal booléen, toggle |
| 5 | `computed()` imbriqué, moyenne, logique conditionnelle |
| 6 | signal tableau, `.update()` avec spread |
| 7 | `computed()` chaîné |
| 8 | `effect()`, effets de bord |
| 9 | `computed()` multiples, pipes |
| 10 | `computed()` + filtre sur tableau |

---

## Dans le projet angulacte

### La page de démonstration `/signals`

Le composant `components/signals/signals.ts` contient des démonstrations commentées, à lire avant les exercices :

| Démo | Notion |
|------|--------|
| 1 | propriété classique **vs** signal : en mode *zoneless* (le mode par défaut d'Angular 22, sans `zone.js`), modifier une propriété ordinaire dans un `setTimeout` ne met **pas** l'écran à jour ; modifier un signal, si |
| 2 | `computed()` : prix TTC dérivé du prix HT et de la TVA |
| 3 | `.update()` pour un compteur |
| 4 | signal de type tableau : mise à jour **immuable** (`[...liste, nouveau]`, jamais `push`) |
| 5 | `untracked()` : lire un signal sans s'y abonner |
| 7 | `effect()` : réagir à un changement |

### Les exercices `/exos-signals`

Chaque exercice est un composant enfant de `ExosSignals` :

```
src/app/components/exos-signals/
├── exos-signals.ts / .html   # la page : affiche les exercices les uns sous les autres
├── ex01-compteur/            # exercice 1 (corrigé)
├── ex02-signal-texte/        # exercice 2
└── ex03-surface/             # exercice 3
```

Pour ajouter l'exercice 4 :

```powershell
ng g c components/exos-signals/ex04-toggle
```

puis, dans le parent :

1. `exos-signals.ts` : ajouter `Ex04Toggle` au tableau `imports` ;
2. `exos-signals.html` : ajouter la balise `<cam-ex04-toggle/>`.

La correction de l'exercice 1 (`ex01-compteur.ts`) montre une bonne pratique : l'interdiction de descendre sous 0 est exprimée **deux fois**, dans la logique (`update` qui plafonne à 0) **et** dans l'affichage, avec un `computed()` qui désactive le bouton :

```typescript
compteur = signal(0);
isDisabled = computed(() => this.compteur() <= 0);
```

```html
<button [disabled]="isDisabled()" (click)="decrement()">-1</button>
```

### Les signals dans le reste du projet

Les signals ne servent pas qu'aux exercices. Repérez-les dans le code de l'application :

| Fichier | Ce qu'il montre |
|---------|-----------------|
| `services/preferences-service.ts` | un signal **partagé** (`couleurPreferee`) lu par le header et le footer, et un `effect()` qui le sauvegarde dans le `localStorage` à chaque changement (exercice 8 en situation réelle) |
| `services/auth-service.ts` | un signal `token` et un `computed()` `currentUser` **déduit** du token : une seule source de vérité |
| `components/header-v2/header-v2.ts` | `toSignal()` pour convertir les évènements du routeur en signal, puis un `computed()` qui reconstruit le menu à chaque navigation et à chaque connexion |
| `components/login/login.ts` | un formulaire dont le modèle est un signal (Signal Forms, [09_Signal_Forms.md](09_Signal_Forms.md)) |
