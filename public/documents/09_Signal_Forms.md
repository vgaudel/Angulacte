# Les Signal Forms en Angular

> **Prérequis** : Angular 22, composants standalone, et surtout les **signals** (`signal()`, `computed()`, voir [03_Signals.md](03_Signals.md)).
> **Objectif** : Construire des formulaires validés avec l'API **Signal Forms** (`@angular/forms/signals`), soumettre les données à un serveur et afficher ses erreurs.
> **Dans angulacte** : les pages **Se connecter** (`/login`) et **Créer un compte** (`/register`), menu **Compte**. Fichiers : `src/app/components/login/` et `src/app/components/register/`.

---

## 1. Pourquoi une nouvelle API de formulaires ?

Angular proposait historiquement deux approches :

| Approche | Idée directrice | Dans angulacte |
|----------|-----------------|----------------|
| **Template-driven** | La logique vit dans le HTML (`ngModel`). | exercices `eb06` à `eb10` |
| **Reactive Forms** | La logique vit dans le TypeScript (`FormGroup`, `FormControl`). | `evenement-form-primeng` |

Les **Signal Forms** sont la troisième génération, **stable depuis Angular 22**. Elles reposent entièrement sur les **signals** :

- La **source de vérité** est un simple objet JavaScript stocké dans un `signal()`.
- Le formulaire se « branche » sur ce signal : toute frappe met à jour le signal, et toute modification du signal met à jour l'écran.
- L'état de validation (`valid`, `errors`, `touched`…) est exposé sous forme de **signals**, donc réactif et lisible directement dans le template.
- La **soumission** (attente du serveur, erreurs renvoyées par le serveur) fait partie de l'API.

---

## 2. Les 3 briques essentielles

Exemple complet : la page de connexion, `components/login/login.ts`.

### a) Le modèle de données (un signal)

```typescript
import { ICredentials } from '../../model/IAuth';   // { username: string; password: string }

identifiants = signal<ICredentials>({ username: '', password: '' });
```

Le modèle a **exactement** la forme de ce qu'on enverra au serveur (`POST /auth/login`).

### b) Le formulaire et son schéma de validation

```typescript
import { form, required } from '@angular/forms/signals';

loginForm = form(
  this.identifiants,                 // 1) le modèle
  (chemin) => {                      // 2) le schéma : les règles
    required(chemin.username, { message: "Le nom d'utilisateur est obligatoire." });
    required(chemin.password, { message: 'Le mot de passe est obligatoire.' });
  },
  {                                  // 3) les options : ici, la soumission (§ 6)
    submission: { action: async () => this.seConnecter() },
  },
);
```

- `form(modèle, schéma, options)` renvoie un **arbre de champs** (`FieldTree`) : `loginForm.username`, `loginForm.password`… un champ par propriété du modèle.
- Le paramètre du schéma (`chemin`) désigne chaque champ pour y attacher des règles : `chemin.username`, `chemin.password`.
- Chaque validateur accepte une option `{ message }` : le texte à afficher.

### c) La liaison dans le template

```html
<input pInputText id="username" [formField]="loginForm.username" />
```

La directive `FormField` (sélecteur `[formField]`) relie une balise de formulaire (`<input>`, `<select>`, `<textarea>`) à un champ, **dans les deux sens**. Elle marque aussi le champ comme « touché » quand l'utilisateur le quitte (`blur`).

Il faut l'ajouter aux `imports` du composant :

```typescript
@Component({
  imports: [
    FormField,        // directive [formField]
    FormRoot,         // directive [formRoot] (§ 6)
    RouterLink,
    InputTextModule, MessageModule, ButtonModule,   // PrimeNG (§ 8)
  ],
  selector: 'cam-login',
  templateUrl: './login.html',
})
export class Login { /* ... */ }
```

---

## 3. Lire l'état d'un champ

Un champ **s'appelle comme une fonction** pour obtenir son **état** :

```
loginForm.username     → le CHAMP   (c'est lui qu'on donne à [formField])
loginForm.username()   → son ÉTAT   (value(), errors(), touched()...)
```

Dans `login.html`, on range l'état dans une variable de template avec `@let`, pour alléger l'écriture :

```html
@let username = loginForm.username();

<input pInputText id="username" [formField]="loginForm.username" />

<!-- On n'affiche les erreurs qu'une fois le champ visité (touched) :
     sinon le formulaire serait rouge dès l'ouverture de la page. -->
@if (username.touched()) {
    @for (erreur of username.errors(); track erreur.kind) {
        <p-message severity="error" variant="simple" size="small">{{ erreur.message }}</p-message>
    }
}
```

Signals disponibles sur l'état d'un champ :

| Signal | Rôle |
|--------|------|
| `value()` | La valeur courante (modifiable : `value.set(...)`). |
| `valid()` / `invalid()` | Le champ est-il valide ? |
| `errors()` | Le tableau des erreurs `{ kind, message }`. |
| `touched()` | L'utilisateur a-t-il quitté le champ (blur) ? |
| `dirty()` | La valeur a-t-elle été modifiée par l'utilisateur ? |
| `pending()` | Une validation **asynchrone** est-elle en cours (§ 9) ? |

On appelle aussi `loginForm()` (la **racine**) pour connaître l'état du formulaire entier : `loginForm().invalid()`, `loginForm().errors()`, `loginForm().submitting()`, `loginForm().reset()`.

---

## 4. Les validateurs intégrés

| Validateur | Exemple | Rôle |
|------------|---------|------|
| `required` | `required(chemin.username)` | Champ non vide. |
| `minLength` | `minLength(chemin.password, 8)` | Longueur minimale. |
| `maxLength` | `maxLength(chemin.bio, 200)` | Longueur maximale. |
| `min` / `max` | `max(chemin.age, 120)` | Bornes numériques. |
| `minDate` / `maxDate` | `maxDate(chemin.naissance, new Date())` | Bornes de date. |
| `pattern` | `pattern(chemin.code, /^[A-Z]+$/)` | Expression régulière. |
| `email` | `email(chemin.mail)` | Format e-mail. |
| `validate` | (§ 5) | Règle **sur mesure**. |

Le schéma de la page d'inscription (`register.ts`) reprend les règles du backend (`POST /auth/register` : nom de 3 caractères minimum, mot de passe de 8 caractères minimum) :

```typescript
registerForm = form(
  this.inscription,                    // signal<{ username, password, confirmation }>
  (chemin) => {
    required(chemin.username, { message: "Le nom d'utilisateur est obligatoire." });
    minLength(chemin.username, 3, { message: 'Au moins 3 caractères.' });

    required(chemin.password, { message: 'Le mot de passe est obligatoire.' });
    minLength(chemin.password, 8, { message: 'Au moins 8 caractères.' });

    required(chemin.confirmation, { message: 'Confirmez le mot de passe.' });
    validate(chemin.confirmation, /* ... § 5 */);
  },
  { submission: { action: async (formulaire) => this.creerCompte(formulaire) } },
);
```

> **Valider côté client ET côté serveur.** La validation Angular évite un aller-retour inutile et guide l'utilisateur. Mais elle s'exécute dans son navigateur : il peut la contourner. Le serveur revérifie **toujours** (ici, il répond `400` si les règles ne sont pas respectées).

---

## 5. La validation croisée (double saisie du mot de passe)

Le cas classique : **la confirmation doit être identique au mot de passe**. On utilise `validate()`, qui donne accès à la valeur du champ validé **et** à celle des autres champs :

```typescript
validate(chemin.confirmation, ({ value, valueOf }) =>
  value() !== valueOf(chemin.password)
    ? { kind: 'confirmationDifferente', message: 'Les mots de passe ne correspondent pas.' }
    : undefined,
);
```

- `value()` → la valeur du champ validé (la confirmation).
- `valueOf(chemin.password)` → la valeur d'un **autre** champ.
- On renvoie une erreur `{ kind, message }`, ou `undefined` si tout va bien.

La règle lit deux signals : elle est donc réévaluée quand **l'un ou l'autre** des deux champs change. Corriger le mot de passe pour qu'il égale la confirmation fait disparaître l'erreur de la confirmation.

---

## 6. Soumettre le formulaire

### a) Déclarer l'action

L'action de soumission est déclarée **avec** le formulaire, dans l'option `submission` (voir § 2.b). C'est une fonction **asynchrone** : elle renvoie une `Promise`.

```typescript
private async seConnecter() {
  const { username, password } = this.identifiants();
  try {
    // login$() renvoie un Observable ; firstValueFrom() le transforme en Promise,
    // que l'on peut attendre avec await.
    await firstValueFrom(this.auth.login$({ username: username.trim(), password }));
  } catch (erreur) {
    // ... (§ 7)
  }
  this.router.navigateByUrl(this.pageDeRetour());
  return undefined; // aucune erreur
}
```

### b) Brancher le `<form>` : `[formRoot]`

```html
<form [formRoot]="loginForm">
    <!-- les champs -->
    <p-button type="submit" label="Se connecter" icon="pi pi-sign-in" fluid
              [loading]="loginForm().submitting()" />
</form>
```

La directive `FormRoot` (sélecteur `form[formRoot]`) prend en charge l'évènement `submit` du `<form>`. Au clic sur le bouton (ou à l'appui sur Entrée), elle :

1. empêche le rechargement de la page et ajoute `novalidate` (pas de bulles de validation du navigateur) ;
2. marque **tous** les champs comme touchés : les erreurs des champs non visités apparaissent ;
3. appelle l'action **seulement si le formulaire n'est pas invalide** ;
4. pendant l'exécution de l'action, `loginForm().submitting()` vaut `true`. Ici, il affiche le spinner du bouton, et une seconde soumission est ignorée (pas de double envoi).

> **Et les validations asynchrones (§ 9) ?** Par défaut, un formulaire dont une validation est encore *en cours* (`pending`) est soumis. Pour attendre qu'il soit complètement **valide**, ajoutez `ignoreValidators: 'none'` dans l'option `submission`.

> **Sans `[formRoot]`**, on peut soumettre soi-même avec la fonction `submit(loginForm)` (importée de `@angular/forms/signals`), par exemple dans un `(click)`.

---

## 7. Afficher les erreurs renvoyées par le serveur

Certaines erreurs ne peuvent être connues **que du serveur** : mauvais mot de passe (`401`), nom d'utilisateur déjà pris (`409`)… Avec les Signal Forms, l'action les **renvoie**, et Angular les range avec les erreurs de validation.

### a) Une erreur pour tout le formulaire : la connexion (`401`)

```typescript
} catch (erreur) {
  if (erreur instanceof HttpErrorResponse && erreur.status === 401) {
    return { kind: 'identifiantsInvalides', message: 'Identifiants invalides.' };
  }
  // Autre problème (serveur arrêté, réseau...) : ce n'est pas la faute des champs.
  this.erreurServeur.set('Le serveur est injoignable. Réessayez plus tard.');
  return undefined;
}
```

L'erreur renvoyée est attachée au formulaire entier. On l'affiche avec `loginForm().errors()` :

```html
@for (erreur of loginForm().errors(); track erreur.kind) {
    <p-message severity="error" icon="pi pi-times-circle">{{ erreur.message }}</p-message>
}
```

Elle **s'efface toute seule** dès que l'utilisateur modifie un champ : inutile de la vider à la main.

> **Pourquoi deux messages différents ?** Sans cette distinction, un serveur éteint se confondrait avec un mauvais mot de passe, et l'utilisateur chercherait en vain son erreur de frappe. Le problème de réseau est donc rangé à part, dans un simple signal (`erreurServeur`).

### b) Une erreur sur un champ précis : l'inscription (`409`)

L'action reçoit en paramètre l'arbre de champs soumis (`formulaire`). La propriété `fieldTree` **rattache** l'erreur à un champ :

```typescript
private async creerCompte(formulaire: FieldTree<IInscription>) {
  try {
    await firstValueFrom(this.auth.register$(identifiants));
  } catch (erreur) {
    if (erreur instanceof HttpErrorResponse && erreur.status === 409) {
      return {
        kind: 'nomDejaPris',
        message: erreur.error?.message,     // "Ce nom d'utilisateur est déjà utilisé"
        fieldTree: formulaire.username,     // ← l'erreur s'affichera SOUS ce champ
      };
    }
    // ...
  }
  // ...
}
```

L'erreur apparaît alors dans `registerForm.username().errors()`, avec les erreurs du schéma (`required`, `minLength`) : le template n'a **rien** de spécial à prévoir. Elle disparaît dès que l'utilisateur modifie ce champ.

---

## 8. Signal Forms et PrimeNG

Les champs d'angulacte sont des `<input>` stylés par PrimeNG (`pInputText`) :

```html
<input pInputText id="username" autocomplete="username" fluid
       [formField]="loginForm.username"
       [class.touche]="username.touched()" />
```

**`[formField]` transmet lui-même l'état du champ à `pInputText`** : `invalid`, `required`, `disabled`… Conséquences :

1. **On n'écrit pas** `[invalid]="..."` sur un élément qui porte `[formField]` : le compilateur le refuse (erreur **NG8022** : *Binding to '[invalid]' is not allowed on nodes using the '[formField]' directive*). Même chose pour `[disabled]`, `[required]`, `[value]`…
2. PrimeNG reçoit `invalid = true` **dès l'ouverture de la page** (un champ obligatoire vide est invalide) et affiche une bordure rouge immédiatement. Pour ne la montrer qu'**après** le passage de l'utilisateur, on ajoute la classe `touche` quand le champ a été touché, et on « neutralise » le rouge tant qu'elle est absente. Pour cela, on redéfinit **sur cet input seulement** la variable CSS du thème Aura qui colore la bordure invalide :

```scss
// login.scss
input:not(.touche) {
    --p-inputtext-invalid-border-color: var(--p-inputtext-border-color);
}
```

Les messages d'erreur utilisent `<p-message>`, et le bouton `<p-button [loading]>` affiche un spinner pendant la soumission. Plus de détails sur PrimeNG dans [16_PrimeNG.md](16_PrimeNG.md).

---

## 9. La validation asynchrone (le titre est-il déjà pris ?)

Certaines règles ne peuvent pas répondre **immédiatement** : savoir si un titre d'évènement est **déjà utilisé** nécessite d'interroger le serveur. Le backend propose justement `GET /evenements/exists/:titre`, qui renvoie `true` ou `false`.

> Dans angulacte, cette vérification existe déjà dans le formulaire **réactif** `evenement-form-primeng`, avec un `AsyncValidatorFn` (`validators/titre-evenement-unique-asyncvalidator.ts`). Voici son équivalent en Signal Forms.

### a) `validateHttp` : le cas simple d'un appel HTTP

```typescript
import { form, required, validateHttp } from '@angular/forms/signals';

evenementForm = form(this.evenement, (chemin) => {
  required(chemin.titre, { message: 'Le titre est obligatoire.' });

  validateHttp(chemin.titre, {
    // 1) La requête à envoyer, recalculée quand le titre change.
    request: ({ value }) => `${API_URL}/evenements/exists/${encodeURIComponent(value())}`,
    // 2) Attendre 300 ms sans frappe avant d'interroger le serveur.
    debounce: 300,
    // 3) Transformer la réponse (true / false) en erreur... ou en rien.
    onSuccess: (existeDeja: boolean) =>
      existeDeja ? { kind: 'titreDejaPris', message: 'Ce titre existe déjà.' } : undefined,
    // 4) Que faire si la requête échoue (serveur arrêté...) ?
    onError: () => ({ kind: 'verificationImpossible', message: 'Vérification impossible.' }),
  });
});
```

- La validation asynchrone **ne s'exécute que si les validations synchrones du champ passent** : pas de requête pour un titre vide.
- `debounce` évite d'envoyer une requête à chaque frappe.
- La requête passe par `HttpClient`, donc par l'intercepteur d'authentification.

### b) `validateAsync` : n'importe quelle source asynchrone

Quand la vérification n'est pas un simple appel HTTP, `validateAsync` s'appuie sur une `resource()` :

```typescript
validateAsync(chemin.titre, {
  params: ({ value }) => value().trim(),          // la valeur surveillée
  factory: (params) =>                            // une resource qui fait le travail
    resource({
      params,
      loader: ({ params: titre }) => firstValueFrom(this.evenementService.evenementExists$(titre)),
    }),
  onSuccess: (existeDeja) =>
    existeDeja ? { kind: 'titreDejaPris', message: 'Ce titre existe déjà.' } : undefined,
  onError: () => ({ kind: 'verificationImpossible', message: 'Vérification impossible.' }),
});
```

| Option | `validateHttp` | `validateAsync` |
|--------|----------------|-----------------|
| Ce qui est surveillé | `request` (une URL ou une requête) | `params` |
| Qui fait le travail | `httpResource`, créé pour vous | la `resource` renvoyée par `factory` |
| Résultat → erreurs | `onSuccess` | `onSuccess` |
| Échec de la requête | `onError` | `onError` |

### c) Afficher l'attente

Pendant la vérification, le champ est **en attente** : `pending()` vaut `true`.

```html
@let titre = evenementForm.titre();

@if (titre.pending()) {
    <small>Vérification du titre…</small>
}
```

---

## 10. Tester un Signal Form

Les tests de `login.spec.ts` et `register.spec.ts` se comportent comme un utilisateur : ils remplissent les vrais `<input>`, puis soumettent le `<form>`.

```typescript
// Simule une saisie : [formField] écoute l'évènement "input"
function saisir(id: string, valeur: string) {
  const input = harness.routeNativeElement!.querySelector<HTMLInputElement>(`#${id}`)!;
  input.value = valeur;
  input.dispatchEvent(new Event('input'));
}

// Simule le clic sur le bouton : [formRoot] écoute l'évènement "submit"
function soumettre() {
  harness.routeNativeElement!.querySelector('form')!
    .dispatchEvent(new Event('submit', { cancelable: true }));
}

it('affiche « Identifiants invalides. » si le serveur répond 401', async () => {
  await ouvrir('/login');
  saisir('username', 'admin');
  saisir('password', 'mauvais');

  soumettre();
  httpMock.expectOne(`${API_URL}/auth/login`)
    .flush({ message: 'Identifiants invalides' }, { status: 401, statusText: 'Unauthorized' });
  await attendre();

  expect(component.loginForm().errors().map((e) => e.kind)).toEqual(['identifiantsInvalides']);
});
```

- `RouterTestingHarness` affiche le composant **via le routeur**, ce qui permet de tester le paramètre `?retour=`.
- `HttpTestingController` remplace le backend : `expectOne()` retrouve la requête, `flush()` simule la réponse.

---

## 11. Exercices

1. **Afficher le mot de passe** : sur `/login`, ajoutez une case à cocher « Afficher le mot de passe » (un signal `afficher`) qui bascule le champ entre `type="password"` et `type="text"` avec `[type]="afficher() ? 'text' : 'password'"`. Contrairement à `[invalid]` ou `[value]`, `[type]` est autorisé à côté de `[formField]` : pourquoi, d'après le § 8 ?
2. **Force du mot de passe** : sur `/register`, affichez en temps réel « Faible / Moyen / Fort » avec un `computed()` basé sur `registerForm.password().value()` (longueur, présence de chiffres, de majuscules).
3. **Règle supplémentaire** : exigez au moins un chiffre dans le mot de passe avec `pattern(chemin.password, /\d/, { message: ... })`. Le backend ne l'exige pas : est-ce un problème ?
4. **Bouton intelligent** : désactivez le bouton « Créer mon compte » tant que `registerForm().invalid()` est vrai. Comparez avec le comportement actuel : qu'y perd l'utilisateur ? (Indice : les erreurs des champs non visités.)
5. **Formulaire d'évènement** : réécrivez `evenement-form-primeng` en Signal Forms : `required` sur les trois champs, `email` sur l'e-mail de l'organisateur, et `validateHttp` pour le titre unique (§ 9). Affichez « Vérification… » pendant `pending()`.
6. **Désactivation conditionnelle** : avec la fonction `disabled()`, désactivez le champ « Confirmation » tant que le mot de passe fait moins de 8 caractères.

---

## 12. À retenir

- Les Signal Forms placent un **signal** au cœur du formulaire : une seule source de vérité.
- `form(modèle, schéma, options)` crée l'arbre de champs ; `[formField]` relie le HTML ; `[formRoot]` gère la soumission.
- Chaque champ **s'appelle comme une fonction** pour lire son état réactif (`errors()`, `touched()`…).
- `validate()` permet les règles sur mesure, y compris la **validation croisée** (double saisie).
- L'action de soumission peut **renvoyer** les erreurs du serveur ; `fieldTree` les rattache à un champ. Elles s'effacent dès que l'utilisateur corrige.
- `validateHttp()` / `validateAsync()` gèrent la **validation asynchrone** ; le champ passe à l'état `pending()` pendant l'attente.
- Avec PrimeNG, `[formField]` transmet lui-même l'état (`invalid`…) au composant : ne le liez pas à la main (NG8022).
- L'API vit dans `@angular/forms/signals` et est **stable** depuis Angular 22.
