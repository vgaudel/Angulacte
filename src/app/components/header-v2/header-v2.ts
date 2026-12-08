import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { MenubarModule } from 'primeng/menubar';
import { MenuItem } from 'primeng/api';
import { PreferencesService } from '../../services/preferences-service';
import { AuthService } from '../../services/auth-service';

// ─────────────────────────────────────────────────────────────────────────────
// EN-TÊTE V2 : barre de navigation RESPONSIVE avec PrimeNG (<p-menubar>)
// ─────────────────────────────────────────────────────────────────────────────
// Même rôle que le composant Header (conservé à côté, pour comparer) :
//   - afficher le logo et les liens vers chaque page ;
//   - mettre en évidence la page courante ;
//   - garder l'ombre colorée choisie dans le PreferencesService.
//
// Ce qui change :
//   ┌─────────────────────────────────┬──────────────────────────────────────────┐
//   │ Header (v1)                     │ HeaderV2                                 │
//   ├─────────────────────────────────┼──────────────────────────────────────────┤
//   │ 12 balises <a routerLink> en    │ UN tableau de données (MenuItem[]) que   │
//   │ dur dans le HTML                │ <p-menubar> transforme en menu           │
//   │ liens tous au même niveau       │ liens rangés en rubriques (sous-menus)   │
//   │ aucun comportement sur mobile   │ sous 960 px de large, le menu se replie  │
//   │                                 │ derrière un bouton « hamburger » (☰)     │
//   │ routerLinkActive="active"       │ page courante calculée dans un computed()│
//   │ aucune notion de connexion      │ rubrique « Compte » qui change selon que │
//   │                                 │ l'utilisateur est connecté ou non        │
//   └─────────────────────────────────┴──────────────────────────────────────────┘
// ─────────────────────────────────────────────────────────────────────────────

// Nos propres types pour DÉCRIRE le menu : plus simples que MenuItem, qui compte
// des dizaines de propriétés optionnelles. On les convertit en MenuItem plus bas.
// Un lien mène à une ROUTE... ou déclenche une ACTION (ex. : « Se déconnecter »,
// qui ne correspond à aucune page). D'où les deux propriétés optionnelles.
interface Lien {
  label: string;
  route?: string;         // chemin déclaré dans app.routes.ts, précédé d'un "/"
  action?: () => void;    // fonction exécutée au clic
  icon?: string;
}

interface Rubrique {
  label: string;
  icon: string;  // classe PrimeIcons : "pi pi-<nom>" (liste sur primeng.dev/icons)
  liens: Lien[];
}

// Style appliqué au libellé de la page courante (et de sa rubrique).
// C'est l'équivalent de la classe .active de header.scss.
const GRAS = { 'font-weight': '700' };

@Component({
  // MenubarModule apporte la balise <p-menubar> (et les templates #start / #end).
  imports: [MenubarModule],
  selector: 'cam-header-v2',
  styleUrl: './header-v2.scss',
  templateUrl: './header-v2.html',
})
export class HeaderV2 {

  // Public : le template lit la couleur préférée pour l'ombre (comme dans Header).
  preferenceService = inject(PreferencesService);

  private router = inject(Router);

  // Le service d'authentification : il dit si quelqu'un est connecté, et qui.
  private auth = inject(AuthService);

  // ───────────────────────────────────────────────────────────── 1) Les données
  // Le menu est une simple DONNÉE : pour ajouter une page, on ajoute une ligne ici,
  // sans toucher au HTML.
  // 💡 Pour une barre « à plat » (sans sous-menus), il suffirait de mettre des
  //    liens directement à la racine. Mais 12 liens côte à côte ne tiennent pas
  //    sur un écran d'ordinateur portable : les rubriques gardent la barre compacte.
  private readonly rubriques: Rubrique[] = [
    {
      label: 'Les bases',
      icon: 'pi pi-book',
      liens: [
        { label: 'Text-interpolation', route: '/textinterpolation' },
        { label: 'Bindings', route: '/bindings' },
        { label: 'ControlFlow', route: '/control-flow' },
        { label: 'Signals', route: '/signals' },
        { label: 'Pipes', route: '/pipes' },
      ],
    },
    {
      label: 'Composants',
      icon: 'pi pi-sitemap',
      liens: [
        { label: 'Input', route: '/produit-list' },
        { label: 'Output', route: '/bureau-vote-list' },
      ],
    },
    {
      label: 'Exercices',
      icon: 'pi pi-pencil',
      liens: [
        { label: 'ExosBindings', route: '/exos-bindings' },
        { label: 'ExosSignals', route: '/exos-signals' },
      ],
    },
    {
      label: 'Évènements',
      icon: 'pi pi-calendar',
      liens: [
        { label: 'Evenements bruts', route: '/evenements' },
        { label: 'Evenements Table', route: '/evenementsprimeng' },
        { label: 'Ajout Evenement', route: '/evenementformprimeng' },
      ],
    },
  ];

  // La rubrique « Compte », elle, n'est PAS fixe : son contenu dépend de la connexion.
  // C'est donc un computed() qui lit l'AuthService. Comme le token y est rangé dans un
  // signal, cette rubrique est recalculée à chaque connexion / déconnexion, et le menu
  // avec elle (puisque `menu`, plus bas, lit `compte`).
  private compte = computed<Rubrique>(() => {
    const utilisateur = this.auth.currentUser();

    if (this.auth.isLoggedIn() && utilisateur) {
      // Connecté : la rubrique porte le nom de l'utilisateur.
      return {
        label: utilisateur.username,
        icon: 'pi pi-user',
        liens: [{ label: 'Se déconnecter', icon: 'pi pi-sign-out', action: () => this.seDeconnecter() }],
      };
    }

    // Déconnecté : on propose de se connecter ou de créer un compte.
    return {
      label: 'Compte',
      icon: 'pi pi-user',
      liens: [
        { label: 'Se connecter', icon: 'pi pi-sign-in', route: '/login' },
        { label: 'Créer un compte', icon: 'pi pi-user-plus', route: '/register' },
      ],
    };
  });

  // ──────────────────────────────────────────────────── 2) L'URL de la page courante
  // Le Router publie ses évènements dans un Observable (router.events) : début de
  // navigation, fin, erreur... On ne garde que les navigations TERMINÉES
  // (NavigationEnd), dont on extrait l'URL finale.
  //   urlAfterRedirects : l'URL APRÈS les redirections. Ex. : "/" est redirigé vers
  //   "/textinterpolation" (voir app.routes.ts) ; c'est cette dernière qu'on veut.
  // toSignal() convertit l'Observable en signal, utilisable dans un computed().
  // initialValue : valeur du signal tant qu'aucune navigation n'est terminée.
  private urlCourante = toSignal(
    this.router.events.pipe(
      filter((evenement) => evenement instanceof NavigationEnd),
      map((evenement) => evenement.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  // ──────────────────────────────────────────────── 3) Le modèle lu par <p-menubar>
  // computed() : recalculé AUTOMATIQUEMENT chaque fois que urlCourante change,
  // c'est-à-dire à chaque navigation. Le menu se redessine alors tout seul.
  //
  // Chaque objet MenuItem décrit une entrée du menu :
  //   label      → le texte affiché
  //   icon       → l'icône (classe PrimeIcons)
  //   items      → les sous-entrées : leur présence fait de l'entrée un SOUS-MENU
  //   routerLink → la route ; <p-menubar> génère lui-même le <a [routerLink]>
  //   command    → une fonction appelée au clic (à la place d'une route)
  //   labelStyle → un style appliqué au libellé (ici : gras si page courante)
  menu = computed<MenuItem[]>(() => {
    // On retire l'éventuelle partie "?param=..." ou "#ancre" pour ne comparer
    // que le chemin : "/bindings?x=1" doit activer le lien "/bindings".
    const chemin = this.urlCourante().split(/[?#]/)[0];

    // La rubrique « Compte » est ajoutée en dernier : elle s'affiche à droite des autres.
    return [...this.rubriques, this.compte()].map((rubrique) => ({
      label: rubrique.label,
      icon: rubrique.icon,
      // La rubrique est en gras si l'UN de ses liens mène à la page courante :
      // ainsi, menu replié, on voit quand même dans quelle rubrique on se trouve.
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

  // Déconnexion : on oublie le token, puis on quitte la page courante, qui est
  // peut-être réservée aux utilisateurs connectés.
  private seDeconnecter(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }

  // Remarque : <p-menubar> ajoute déjà la classe "p-menubar-item-link-active" au
  // lien de la page courante (il utilise routerLinkActive en interne), mais le thème
  // Aura ne lui donne aucun style. Pour la styler depuis header-v2.scss, il faudrait
  // « percer » l'encapsulation CSS d'Angular (::ng-deep), car ce lien est créé par
  // le template de PrimeNG, pas par le nôtre. Passer par labelStyle, une propriété
  // du MenuItem, évite ce problème : tout se décide dans les données.
}
