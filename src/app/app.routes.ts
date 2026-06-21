import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { roleGuard } from './guards/role-guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./components/login/login').then(m => m.LoginComponent) },
  { path: 'register', loadComponent: () => import('./components/register/register').then(m => m.RegisterComponent) },
  { path: 'change-password', loadComponent: () => import('./components/change-password/change-password').then(m => m.ChangePasswordComponent) },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./components/dashboard/dashboard').then(m => m.DashboardComponent)
  },
  {
    path: 'tickets/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./components/ticket-detail/ticket-detail').then(m => m.TicketDetailComponent)
  },
  {
    path: 'archive',
    canActivate: [authGuard, roleGuard(['Admin', 'TeamLead', 'Agent'])],
    loadComponent: () => import('./components/archive/archive').then(m => m.ArchiveComponent)
  },
  {
    path: 'archive/:id',
    canActivate: [authGuard, roleGuard(['Admin', 'TeamLead', 'Agent'])],
    loadComponent: () => import('./components/archive-detail/archive-detail').then(m => m.ArchiveDetailComponent)
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['Admin'])],
    loadComponent: () => import('./components/admin/admin').then(m => m.AdminComponent)
  },
  {
    path: 'account',
    canActivate: [authGuard],
    loadComponent: () => import('./components/account/account').then(m => m.AccountComponent)
  },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'dashboard' }
];