import { Routes } from '@angular/router';
import { Home } from './features/home/home';
import { MapsComponent } from './core/maps/maps.component';
import { adminGuard } from './core/guards/admin.guard';



export const routes: Routes = [
  { path: '', component: Home },
  { path: 'home', component: Home, runGuardsAndResolvers: 'always' },
  { path: 'maps', component: MapsComponent },
  { path: 'stations', loadComponent: () => import('./features/stations/stations').then(m => m.Stations) },
  { path: 'compte', loadComponent: () => import('./features/account/account').then((m) => m.Account) },
  { path: 'admin', canMatch: [adminGuard], loadComponent: () => import('./features/admin/admin').then((m) => m.Admin) },
  { path: 'login', loadComponent: () => import('./features/auth/login/login').then(m => m.LoginComponent) },
  { path: 'register', loadComponent: () => import('./features/auth/register/register').then(m => m.RegisterComponent) },
  { path: 'forgot-password', loadComponent: () => import('./features/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword) },
  {path: 'realtime',loadComponent: () =>import('./features/realtime/realtime').then(m => m.default)},
  { path: '**', redirectTo: '' }

];
