# Mise en production de l'application

## Objectif

À la fin de ce document, vous saurez comment préparer et publier l'application Angular **angulacte** pour qu'elle puisse être utilisée en dehors du poste de développement.

L'idée générale est simple :

1. vérifier que le projet fonctionne en local,
2. fabriquer une version optimisée,
3. déposer les fichiers générés sur un hébergement,
4. vérifier que l'application communique bien avec son API.

---

## 1. Comprendre la différence entre développement et production

Pendant la formation, vous avez surtout travaillé en mode développement (`ng serve`).

Dans ce mode :
- Angular recharge l'application automatiquement à chaque modification,
- les messages d'erreur sont plus détaillés,
- les fichiers ne sont pas optimisés.

La mise en production consiste à générer une version :
- plus légère,
- plus rapide,
- prête à être publiée.

---

## 2. Pré-requis

Avant de lancer la mise en production, il faut vérifier :

- que Node.js et npm sont installés (voir [01_Angular_CLI.md](01_Angular_CLI.md)),
- que les dépendances du projet sont présentes,
- que l'application compile **et que les tests passent**,
- que le backend utilisé par l'application (`Express-API-REST-Evenements`) est également disponible.

---

## 3. Se placer dans le bon dossier

Ouvrez un terminal dans le dossier du projet Angular :

```bash
cd angularProject/angulacte
```

Si nécessaire, installez les dépendances :

```bash
npm install
```

---

## 4. Tester le projet avant publication

Avant de publier, il faut vérifier que le projet fonctionne en local.

```bash
npm start            # ou : ng serve
```

Ouvrez `http://localhost:4200` et vérifiez :
- l'affichage et la navigation (menu, chaque page),
- la connexion (`admin` / `admin123`) et la création de compte,
- le tableau des évènements (`/evenementsprimeng`) : chargement, ajout, suppression,
- la console du navigateur (F12) : aucune erreur rouge.

Lancez aussi les tests une fois :

```bash
ng test --watch=false
```

> En formation, c'est une bonne habitude : on vérifie d'abord localement avant de publier.

---

## 5. Générer la version de production

Une fois les vérifications terminées, on lance la construction de production :

```bash
npm run build        # ou : ng build (la configuration "production" est celle par défaut)
```

Le terminal affiche la liste des fichiers produits et leur taille :

```text
Initial chunk files | Names                   |  Raw size | Estimated transfer size
main-….js           | main                    | 776.43 kB |               176.66 kB
styles-….css        | styles                  |  14.93 kB |                 2.49 kB
                    | Initial total           | 791.35 kB |               179.15 kB

Lazy chunk files    | Names                   |  Raw size | Estimated transfer size
chunk-….js          | evenement-table-primeng | 536.62 kB |                85.02 kB
chunk-….js          | register                |   4.84 kB |                 1.73 kB
chunk-….js          | login                   |   3.84 kB |                 1.55 kB
...

▲ [WARNING] bundle initial exceeded maximum budget. Budget 500.00 kB was not met by 291.35 kB with a total of 791.35 kB.

Output location: …\angulacte\dist\angulacte
```

Comment lire ce résultat :

- **Initial chunk files** : ce qui est téléchargé **au démarrage**, quelle que soit la page.
- **Lazy chunk files** : ce qui n'est téléchargé **qu'à la visite** d'une page en `loadComponent` (voir [05_Routing.md](05_Routing.md), § 9).
- **Estimated transfer size** : la taille réellement transférée, une fois compressée par le serveur.
- **Le `WARNING` de budget** : `angular.json` fixe des **budgets** pour le bundle initial, un avertissement à 500 ko et une **erreur** à 1 Mo. Au-delà de 1 Mo, le build **échoue**. angulacte dépasse l'avertissement à cause de PrimeNG (thème et barre de menu, nécessaires dès le démarrage) : l'analyse détaillée est dans [16_PrimeNG.md](16_PrimeNG.md), partie 3.

Angular génère les fichiers dans :

```text
dist/angulacte/browser
```

Ce dossier contient tout ce qu'il faut mettre en ligne :
- `index.html`,
- le JavaScript compilé (`main-….js`, `chunk-….js`),
- le CSS (`styles-….css`) et les polices des icônes (`media/`),
- les fichiers de `public/` (`beard.svg`, `favicon.ico`, et ces documents dans `documents/`).

---

## 6. Ce que fait Angular pendant le build

Quand Angular construit l'application pour la production, il :

- **compile** les templates en JavaScript (plus de compilateur à télécharger dans le navigateur),
- **supprime le code inutilisé** (*tree shaking*) et **minifie** les fichiers,
- **découpe** l'application en morceaux (*chunks*) chargés à la demande,
- ajoute une **empreinte** (*hash*) dans le nom des fichiers (`main-SHQA7HN3.js`) : à chaque nouvelle version, le nom change, et le navigateur ne peut pas réutiliser par erreur une ancienne version en cache.

Autrement dit, on ne publie pas le dossier `src`, on publie le résultat du dossier `dist`.

---

## 7. Publier l'application

### Cas le plus simple : hébergement statique

Une application Angular compilée est un ensemble de fichiers **statiques** : n'importe quel serveur web peut les servir, par exemple :

- GitHub Pages (voir [11_publication_githubpages.md](11_publication_githubpages.md)),
- Netlify, Vercel,
- un serveur Apache, Nginx, ou IIS sous Windows.

Dans tous les cas, le principe reste le même :

1. prendre le **contenu** de `dist/angulacte/browser`,
2. l'envoyer sur le serveur web,
3. configurer le serveur pour renvoyer `index.html` pour toute URL inconnue.

### Pourquoi l'étape 3 ? Le *fallback* vers `index.html`

Ouvrez `/evenements` puis appuyez sur F5. En production, le navigateur demande au serveur le fichier `/evenements`… qui n'existe pas : seul `index.html` existe. Sans configuration, le serveur répond **404**. Il faut donc lui dire : « si le fichier demandé n'existe pas, renvoie `index.html` » ; Angular lira alors l'URL et affichera la bonne page.

- **Nginx** :
  ```nginx
  location / {
    try_files $uri $uri/ /index.html;
  }
  ```
- **Apache** (fichier `.htaccess`) :
  ```apache
  RewriteEngine On
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^ index.html [L]
  ```
- **GitHub Pages** : pas de configuration possible, on publie une copie de `index.html` nommée `404.html` (voir le document 11).

---

## 8. Attention au backend et aux appels HTTP

C'est le point le plus important pour ce projet.

L'adresse du backend est écrite **une seule fois**, dans `src/app/services/auth-service.ts` :

```typescript
export const API_URL = 'http://localhost:3001';
```

Cela fonctionne sur votre machine. Mais en production, `localhost` désigne **la machine du visiteur**, pas votre serveur : l'application chercherait l'API sur l'ordinateur de chaque utilisateur.

Il faut donc :

- **déployer aussi le backend** (Render, Railway, un serveur Node…), avec ses variables d'environnement : `PORT`, `JWT_EXPIRES_IN` et surtout un `JWT_SECRET` **long, aléatoire et différent** de celui de développement ;
- **remplacer `API_URL`** par l'adresse publique du backend, par exemple `https://mon-api.exemple.com` ;
- **restreindre CORS** côté serveur : le backend appelle `app.use(cors())`, qui accepte les requêtes de **n'importe quel site**. En production, on n'autorise que l'adresse du front : `app.use(cors({ origin: 'https://mon-compte.github.io' }))` ;
- **utiliser HTTPS** pour le front et le back : le token JWT voyage dans chaque requête ; en HTTP, il circulerait en clair sur le réseau.

> Les comptes créés sur `/register` sont stockés **en mémoire** par le backend de formation : ils disparaissent à chaque redémarrage. Seul le compte de démonstration `admin` / `admin123` est recréé au démarrage. Un vrai déploiement nécessite une base de données.

---

## 9. Bonne pratique recommandée : utiliser les environnements Angular

Plutôt que de modifier `API_URL` à la main avant chaque mise en production (et d'oublier de le remettre ensuite), on utilise des **fichiers d'environnement**.

```bash
ng generate environments
```

Le CLI crée deux fichiers, et configure `angular.json` pour qu'en développement (`ng serve`) le second **remplace** le premier :

```typescript
// src/environments/environment.ts : utilisé par ng build (production)
export const environment = {
  apiUrl: 'https://mon-api.exemple.com',
};
```

```typescript
// src/environments/environment.development.ts : utilisé par ng serve
export const environment = {
  apiUrl: 'http://localhost:3001',
};
```

Puis, dans `auth-service.ts`, `API_URL` ne contient plus d'adresse écrite en dur :

```typescript
import { environment } from '../../environments/environment';

export const API_URL = environment.apiUrl;
```

Comme `EvenementService` et `authInterceptor` utilisent déjà `API_URL`, **rien d'autre ne change**. C'est le bénéfice d'avoir écrit l'adresse à un seul endroit.

---

## 10. Vérifications après mise en ligne

Une fois l'application publiée, il faut contrôler :

- que la page s'ouvre correctement,
- que les styles et les icônes sont chargés,
- que les routes Angular fonctionnent, **y compris après un F5** sur `/evenements`,
- que la connexion fonctionne et que les appels API répondent (onglet **Réseau** de F12),
- qu'aucune erreur importante n'apparaît dans la console du navigateur (CORS, 404, *mixed content* si le front est en HTTPS et l'API en HTTP).

---

## 11. Résumé très simple

Pour mettre angulacte en production, on retient surtout ceci :

1. je teste mon application en local (`ng serve`, `ng test --watch=false`),
2. je lance le build de production (`npm run build`),
3. je récupère le contenu de `dist/angulacte/browser`,
4. je le publie sur un serveur web configuré avec le *fallback* vers `index.html`,
5. je fais attention à l'adresse réelle du backend (`API_URL`, environnements).

---

## 12. Mini check-list de fin

Avant de dire que l'application est en production, je vérifie :

- [ ] les tests passent,
- [ ] le projet compile sans **erreur** de budget,
- [ ] le dossier `dist/angulacte/browser` est bien généré,
- [ ] le frontend est publié sur un serveur, avec le *fallback* vers `index.html`,
- [ ] le backend est déployé, avec son propre `JWT_SECRET`,
- [ ] `API_URL` ne pointe plus vers `localhost`,
- [ ] CORS n'autorise que l'adresse du front,
- [ ] tout est servi en HTTPS,
- [ ] le site fonctionne dans le navigateur.

---

## Conclusion pédagogique

La mise en production n'est pas une magie supplémentaire : c'est surtout une méthode.

On prépare, on construit, on publie, puis on vérifie.

Si vous retenez une seule idée, c'est celle-ci :

> en Angular, on développe dans `src`, mais on met en ligne ce qui est généré dans `dist`.
