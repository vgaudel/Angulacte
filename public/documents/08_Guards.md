# Les Guards (gardes de route) en Angular

> **Prérequis** : Angular 22, notions de routing ([05_Routing.md](05_Routing.md)), `inject()`.
> **Dans angulacte** : `src/app/guards/auth-guard.ts` (deux guards, `authGuard` et `guestGuard`) et son test `auth-guard.spec.ts`.
> **Objectif** : Comprendre le rôle des guards, connaître leurs différents types, et savoir écrire des **guards fonctionnels** (l'approche moderne) pour protéger une application.

---

## 1. Pourquoi des guards ?

Le routeur d'Angular affiche des composants selon l'URL. Mais on veut souvent **contrôler l'accès** :

- Empêcher un utilisateur non connecté d'accéder à `/admin`.
- Demander confirmation avant de quitter un formulaire non enregistré.
- Charger des données **avant** d'afficher une page.
- Éviter de télécharger un module réservé à certains rôles.

Un **guard** est une fonction que le routeur exécute **avant** (ou pendant) une navigation. Selon ce qu'elle renvoie, la navigation est **autorisée**, **bloquée** ou **redirigée**.

> **Règle directrice** : un guard décide *si* et *comment* une navigation a lieu. Il ne doit pas contenir de logique métier lourde — juste une décision.

---

## 2. Les valeurs de retour possibles

Un guard renvoie l'un des types suivants (directement, ou via une `Promise` / un `Observable`) :

| Valeur retournée | Effet |
|------------------|-------|
| `true` | Navigation **autorisée** |
| `false` | Navigation **bloquée** |
| `UrlTree` (via `router.createUrlTree` ou `redirectTo`) | **Redirection** vers une autre route |

---

## 3. Les types de guards

| Guard | Type de fonction | Rôle |
|-------|------------------|------|
| **CanActivate** | `CanActivateFn` | Peut-on **entrer** sur cette route ? |
| **CanActivateChild** | `CanActivateChildFn` | Peut-on entrer sur ses **routes enfants** ? |
| **CanDeactivate** | `CanDeactivateFn<T>` | Peut-on **quitter** cette route ? |
| **CanMatch** | `CanMatchFn` | Cette route doit-elle être **prise en compte** (utile pour le lazy loading et les rôles) ? |
| **Resolve** | `ResolveFn<T>` | **Précharger** des données avant l'affichage |

> **Note** : depuis Angular 15, les guards **basés sur des classes** (`CanActivate` en tant qu'interface) sont **dépréciés**. On écrit désormais des **guards fonctionnels**.

---

## 4. Écrire un guard fonctionnel : `CanActivateFn`

Un guard fonctionnel est une **simple fonction**. On y utilise `inject()` pour récupérer nos services (le `constructor` n'existe pas ici).

Le squelette se génère avec le CLI (choisir `CanActivate` dans la liste proposée) :

```powershell
ng g guard guards/auth      # crée guards/auth-guard.ts et auth-guard.spec.ts
```

Voici le guard d'angulacte, une fois complété :

```typescript
// guards/auth-guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth-service';

// Réservé aux utilisateurs connectés.
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    return true; // accès autorisé
  }

  // Sinon : on redirige vers la page de connexion en mémorisant l'URL cible
  // (state.url, ex. "/evenementsprimeng") dans le query param "retour".
  return router.createUrlTree(['/login'], {
    queryParams: { retour: state.url },
  });
};
```

On l'attache à une route via la propriété `canActivate` (un tableau : on peut enchaîner plusieurs guards) :

```typescript
// app.routes.ts (extrait)
import { authGuard, guestGuard } from './guards/auth-guard';

{ path: 'evenementsprimeng', canActivate: [authGuard],
  loadComponent: () => import('./components/evenement-table-primeng/evenement-table-primeng')
                         .then(m => m.EvenementTablePrimeng) },
```

Essayez : déconnecté, ouvrez `/evenementsprimeng`. Vous arrivez sur `/login?retour=%2Fevenementsprimeng`. Connectez-vous (`admin` / `admin123`) : la page de connexion lit `retour` et vous ramène sur le tableau.

### Le guard inverse : `guestGuard`

Les pages `/login` et `/register` n'ont aucun sens pour un utilisateur **déjà** connecté. Le même fichier déclare donc un second guard, qui fait l'inverse :

```typescript
// Réservé aux visiteurs NON connectés : un utilisateur connecté est renvoyé à l'accueil.
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isLoggedIn() ? router.createUrlTree(['/']) : true;
};
```

```typescript
{ path: 'login', canActivate: [guestGuard], loadComponent: ... },
{ path: 'register', canActivate: [guestGuard], loadComponent: ... },
```

> **Un guard n'est pas de la sécurité** : il ne fait que masquer une page. Le code Angular s'exécute chez l'utilisateur, qui peut le contourner ou appeler directement l'API. La vraie protection se fait **côté serveur** : dans `Express-API-REST-Evenements`, le middleware `authenticateJWT` refuse `PUT` et `DELETE` sans token valide. La mise en œuvre complète (service, intercepteur, pages de connexion et d'inscription) est décrite dans [13_Authentification_JWT.md](13_Authentification_JWT.md).

---

## 5. `CanDeactivate` : confirmer avant de quitter

Très utile pour **prévenir la perte de données** d'un formulaire.

```typescript
// unsaved-changes.guard.ts
import { CanDeactivateFn } from '@angular/router';

// On impose que le composant expose une méthode `peutQuitter()`.
export interface FormulaireQuittable {
  peutQuitter: () => boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<FormulaireQuittable> = (
  composant,
) => {
  if (composant.peutQuitter()) {
    return true;
  }
  return confirm('Des modifications ne sont pas enregistrées. Quitter quand même ?');
};
```

Dans le composant :

```typescript
export class EditionProfil implements FormulaireQuittable {
  private modifie = false;
  peutQuitter = () => !this.modifie;
}
```

---

## 6. `CanMatch` : guard + lazy loading + rôles

`CanMatch` s'exécute **avant** même de charger le composant/module. Si plusieurs routes ont le même chemin, il permet d'en choisir une selon le rôle.

```typescript
// guards/admin-guard.ts
import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { AuthService } from '../services/auth-service';

export const estAdminGuard: CanMatchFn = () => {
  return inject(AuthService).isAdmin();   // méthode déjà présente dans AuthService
};
```

```typescript
{
  path: 'tableau-de-bord',
  canMatch: [estAdminGuard],
  loadComponent: () => import('./admin-board').then(m => m.AdminBoard),
}
```

> **Avantage** : si le guard renvoie `false`, Angular ne télécharge **même pas** le code du composant.

> **Attention à la différence de comportement** : quand un `canMatch` renvoie `false`, la route est **ignorée** et le routeur continue à chercher plus bas dans le tableau. Dans angulacte, il tomberait sur `'**'` et afficherait la page Signals, sans explication. Pour rediriger, un `canMatch` peut lui aussi renvoyer un `UrlTree`.

---

## 7. `ResolveFn` : précharger des données

Un *resolver* récupère des données **avant** l'affichage de la page, évitant un écran vide qui se remplit après coup.

```typescript
// resolvers/evenement-resolver.ts
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { EvenementService } from '../services/evenement-service';
import { IEvenement } from '../model/IEvenement';

export const evenementResolver: ResolveFn<IEvenement> = (route) => {
  const id = route.paramMap.get('id')!;
  return inject(EvenementService).getEvenementById$(id); // peut renvoyer un Observable
};
```

```typescript
{
  path: 'evenements/:id',
  component: EvenementDetail,
  resolve: { evenement: evenementResolver },
}
```

Dans le composant, on lit la donnée déjà résolue :

```typescript
private route = inject(ActivatedRoute);
evenement = this.route.snapshot.data['evenement'];
```

---

## 8. Bonnes pratiques

- **Toujours utiliser des guards fonctionnels** (les classes sont dépréciées).
- **Un guard = une responsabilité** : `authGuard`, `guestGuard`, `estAdminGuard`, `unsavedChangesGuard`...
- **Le guard pose la question, le service y répond** : `authGuard` ne lit pas le `localStorage` lui-même, il demande `auth.isLoggedIn()`. La règle « être connecté » n'est écrite qu'à un seul endroit.
- **Rediriger avec un `UrlTree`** plutôt que d'appeler `router.navigate()` puis renvoyer `false`.
- **Préférer `CanMatch` à `CanActivate`** pour protéger du code *lazy-loaded* (on évite de le télécharger).
- Garder les guards **rapides** : ils s'exécutent à chaque navigation.

---

## 9. Tester un guard

Un guard fonctionnel appelle `inject()` : on l'exécute donc dans le contexte d'injection de `TestBed`, avec `TestBed.runInInjectionContext`. Extrait de `guards/auth-guard.spec.ts` :

```typescript
const executer = (guard: CanActivateFn, url: string) =>
  TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );

it('authGuard redirige vers /login en retenant la page demandée', () => {
  const resultat = executer(authGuard, '/evenementsprimeng');
  // serializeUrl transforme l'UrlTree en texte, plus facile à comparer
  expect(TestBed.inject(Router).serializeUrl(resultat as UrlTree))
    .toBe('/login?retour=%2Fevenementsprimeng');
});
```

Pour simuler un utilisateur connecté, le test place un faux token JWT dans le `localStorage` **avant** que l'`AuthService` soit créé (fonction `fauxToken()` de `src/app/testing/faux-token.ts`).

---

## 10. Exercices

1. **Guard par rôle** : créez `estAdminGuard` (§ 6) et réservez la page `/evenementformprimeng` aux administrateurs. Testez avec `admin` / `admin123`, puis avec un compte créé sur `/register` (rôle `user`).
2. **`canMatch` + redirection** : remplacez `canActivate: [authGuard]` par un `canMatch` sur `/evenementsprimeng`. Vérifiez dans l'onglet **Réseau** (F12) qu'un visiteur non connecté ne télécharge plus le fichier `evenement-table-primeng`. Faites en sorte qu'il soit quand même redirigé vers `/login` (indice : renvoyer un `UrlTree`).
3. **Quitter sans enregistrer** : sur `/register`, ajoutez un `CanDeactivateFn` qui demande confirmation si un champ a été modifié (`registerForm().dirty()`).

---

## 11. Récapitulatif

| Besoin | Guard |
|--------|-------|
| Bloquer l'accès à une page | `CanActivateFn` |
| Bloquer ses routes enfants | `CanActivateChildFn` |
| Confirmer avant de quitter | `CanDeactivateFn` |
| Choisir/protéger une route *lazy* selon le rôle | `CanMatchFn` |
| Charger des données avant affichage | `ResolveFn` |

Les guards sont la **porte d'entrée** de vos routes : ils garantissent qu'un utilisateur voit **la bonne page, avec les bonnes données, s'il en a le droit**.
