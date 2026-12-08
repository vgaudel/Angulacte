import { Routes } from '@angular/router';
import { TextInterpolation } from './components/text-interpolation/text-interpolation';
import { Bindings } from './components/bindings/bindings';
import { ExosBindings } from './components/exos-bindings/exos-bindings';
import { Signals } from './components/signals/signals';
import { BureauVoteList } from './components/bureau-vote-list/bureau-vote-list';
import { ExosSignals } from './components/exos-signals/exos-signals';
import { ProduitList } from './components/produit-list/produit-list';
import { ControlFlow } from './components/control-flow/control-flow';
import { Pipes } from './components/pipes/pipes';
import { EvenementTableBrut } from './components/evenement-table-brut/evenement-table-brut';
import { authGuard, guestGuard } from './guards/auth-guard';

export const routes: Routes = [
    { path: '', redirectTo: 'textinterpolation', pathMatch: 'full' },
    { path: 'textinterpolation', component: TextInterpolation},
    { path: 'bindings', component: Bindings},
    { path: 'control-flow', component: ControlFlow},
    { path: 'exos-bindings', component: ExosBindings},
    { path: 'signals', component: Signals},
    { path: 'exos-signals', component: ExosSignals},
    { path: 'produit-list', component: ProduitList},
    { path: 'bureau-vote-list', component: BureauVoteList},
    { path: 'pipes', component: Pipes},
    { path: 'evenements', component: EvenementTableBrut},
    // Routes PrimeNG en chargement différé (lazy loading) : les composants PrimeNG
    // sont volumineux, on ne les télécharge qu'à la première visite de la page.
    // canActivate: [authGuard] : réservées aux utilisateurs connectés (sinon, redirection
    // vers /login?retour=...). On y ajoute et supprime des évènements.
    { path: 'evenementsprimeng', canActivate: [authGuard],
      loadComponent: () => import('./components/evenement-table-primeng/evenement-table-primeng')
                             .then(m => m.EvenementTablePrimeng) },
    { path: 'evenementformprimeng', canActivate: [authGuard],
      loadComponent: () => import('./components/evenement-form-primeng/evenement-form-primeng')
                             .then(m => m.EvenementFormPrimeng) },
    // Authentification (Signal Forms). canActivate: [guestGuard] : un utilisateur déjà
    // connecté est renvoyé à l'accueil. Ces routes doivent être déclarées AVANT '**'.
    { path: 'login', canActivate: [guestGuard],
      loadComponent: () => import('./components/login/login').then(m => m.Login) },
    { path: 'register', canActivate: [guestGuard],
      loadComponent: () => import('./components/register/register').then(m => m.Register) },
    { path: '**', component: Signals},
];
