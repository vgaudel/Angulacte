# Publier l'application angulacte sur GitHub Pages

## Objectif

Ce document explique, pas à pas, comment mettre en ligne l'application Angular **angulacte** sur **GitHub Pages**.

Le but est d'obtenir une URL publique du type :

```text
https://votre-compte.github.io/angulacte/
```

> Lisez d'abord [10_mise_en_production.md](10_mise_en_production.md) : il explique le build de production et le problème de l'adresse du backend.

---

## 1. Comprendre l'idée générale

GitHub Pages permet d'héberger gratuitement un site **statique** (des fichiers HTML, CSS, JavaScript, sans code exécuté sur le serveur).

Une application Angular compilée est exactement cela. Pour la publier, il faut :

1. construire l'application,
2. envoyer les fichiers générés dans un dépôt GitHub,
3. activer GitHub Pages.

---

## 2. Pré-requis

Avant de commencer, il faut avoir :

- un compte GitHub,
- Git installé sur le poste (`git --version`),
- l'application qui compile (`npm run build`) et dont les tests passent (`ng test --watch=false`).

---

## 3. Le dépôt Git du projet

`ng new` a déjà fait un `git init` et un premier commit : angulacte est un dépôt Git **local** (dossier caché `.git`). Vérifiez s'il est déjà relié à GitHub :

```bash
git remote -v
```

- **Une ligne `origin https://github.com/...` s'affiche** : le dépôt GitHub existe déjà, passez à l'étape 4.
- **Rien ne s'affiche** : créez le dépôt sur GitHub (**New repository**, nommé par exemple `angulacte`, sans README), puis reliez-le :

```bash
git remote add origin https://github.com/VOTRE_COMPTE/angulacte.git
```

> Le **nom du dépôt** fera partie de l'adresse du site : `https://votre-compte.github.io/angulacte/`. Retenez-le **avec ses majuscules éventuelles**, il servira à l'étape 5.

---

## 4. Envoyer le projet sur GitHub

Depuis le terminal, dans le dossier `angularProject/angulacte` :

```bash
git add .
git commit -m "Version à publier"
git push -u origin main
```

Le fichier `.gitignore` généré par le CLI exclut déjà `node_modules/` et `dist/` : seul le code source est envoyé.

---

## 5. Faire un build adapté à GitHub Pages : `--base-href`

Sur GitHub Pages, l'application n'est pas à la racine du domaine, mais dans un **sous-dossier** portant le nom du dépôt : `/angulacte/`.

Or le fichier `index.html` contient `<base href="/">` : le navigateur chercherait `main-….js` à la racine (`https://votre-compte.github.io/main-….js`) au lieu de `/angulacte/main-….js`, et le routeur construirait de mauvaises URL. On précise donc le *base href* lors du build :

```bash
ng build --base-href "/angulacte/"
```

ou, via le script npm :

```bash
npm run build -- --base-href "/angulacte/"
```

> Le nom utilisé dans le base href doit correspondre **exactement** au nom du dépôt GitHub, majuscules comprises (dépôt `Angulacte` → `--base-href "/Angulacte/"`), avec un `/` au début **et** à la fin.

---

## 6. Où se trouvent les fichiers à publier ?

Après le build, Angular génère les fichiers dans :

```text
dist/angulacte/browser
```

C'est ce contenu qu'il faudra publier.

---

## 7. Méthode simple avec la branche gh-pages

Une méthode courante consiste à publier le contenu du dossier généré dans une branche spéciale :

```text
gh-pages
```

### Principe

- la branche `main` contient le **code source**,
- la branche `gh-pages` contient les **fichiers compilés**.

---

## 8. Publication avec le package angular-cli-ghpages

L'outil `angular-cli-ghpages` automatise l'envoi vers la branche `gh-pages`.

### Installation

Dans le projet Angular :

```bash
npm install -D angular-cli-ghpages
```

### Publication

Après le build de l'étape 5, lancer :

```bash
npx angular-cli-ghpages --dir=dist/angulacte/browser
```

Cette commande :

- envoie les fichiers compilés vers la branche `gh-pages` (en la créant si besoin) ;
- crée une copie de `index.html` nommée **`404.html`**. GitHub Pages ne permet aucune configuration serveur ; mais pour toute URL inconnue (`/angulacte/evenements` après un F5), il sert `404.html`… qui contient l'application Angular, laquelle affiche la bonne page. C'est le *fallback* décrit dans le document 10 ;
- ajoute un fichier `.nojekyll`, qui empêche GitHub de traiter le site avec son moteur Jekyll.

---

## 9. Activer GitHub Pages sur le dépôt

Sur GitHub :

1. ouvrir le dépôt,
2. aller dans **Settings**,
3. ouvrir la section **Pages**,
4. choisir la source : **Deploy from a branch**,
5. sélectionner la branche **gh-pages** et le dossier **/ (root)**,
6. enregistrer.

GitHub fournit ensuite l'URL publique.

---

## 10. Adresse finale du site

L'adresse ressemblera à ceci :

```text
https://VOTRE_COMPTE.github.io/angulacte/
```

Il faut parfois attendre une ou deux minutes avant que le site soit disponible.

---

## 11. Point d'attention très important : le backend

GitHub Pages héberge uniquement le frontend statique.

Cela signifie que :
- angulacte peut être publié sur GitHub Pages,
- mais le backend Node/Express `Express-API-REST-Evenements` ne sera pas hébergé avec lui.

Or `API_URL` vaut `http://localhost:3001` (dans `src/app/services/auth-service.ts`). Une fois en ligne :

- la page d'accueil, les cours et les exercices fonctionnent (ils n'appellent pas l'API) ;
- la liste des évènements, la connexion et l'inscription **échouent** : le navigateur de chaque visiteur cherche l'API… sur sa propre machine.

Il faudra donc :

- héberger le backend ailleurs,
- remplacer `API_URL` par sa vraie adresse publique (idéalement avec les fichiers d'environnement, voir le document 10, § 9),
- servir ce backend en **HTTPS** : une page en HTTPS (comme GitHub Pages) n'a pas le droit d'appeler une API en HTTP (blocage *mixed content*),
- vérifier que le serveur autorise les requêtes CORS venant de `https://votre-compte.github.io`.

---

## 12. Vérifications après publication

Une fois le site publié, il faut vérifier :

- que l'URL s'ouvre bien,
- que la page d'accueil s'affiche, avec le logo et les icônes du menu,
- que le routage fonctionne, **y compris après un F5** sur une autre page que l'accueil,
- que les styles sont chargés,
- que les appels HTTP répondent correctement (si le backend a été déployé).

Si la page reste **blanche**, ouvrez la console (F12) : des erreurs 404 sur `main-….js` signalent presque toujours un `--base-href` oublié ou mal orthographié.

---

## 13. Résumé ultra simple

Pour publier sur GitHub Pages :

1. je pousse mon projet sur GitHub,
2. je fais un build avec le bon base href (`--base-href "/angulacte/"`),
3. je publie le dossier `dist/angulacte/browser` sur la branche `gh-pages`,
4. j'active GitHub Pages dans les réglages du dépôt,
5. je teste l'URL publique.

---

## 14. Exemple de séquence complète

```bash
cd angularProject/angulacte
npm install
ng test --watch=false
ng build --base-href "/angulacte/"
npm install -D angular-cli-ghpages
npx angular-cli-ghpages --dir=dist/angulacte/browser
```

---

## Conclusion pédagogique

GitHub Pages est une bonne solution pour montrer une application Angular en ligne rapidement.

C'est très pratique pour :
- un exercice,
- un portfolio,
- une démonstration,
- un rendu de formation.

> En revanche, si l'application dépend d'une API, il faudra aussi penser à publier le backend séparément.
