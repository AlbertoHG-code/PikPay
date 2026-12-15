import type { Routes } from '@angular/router';

import { sesionGuard } from './core/auth';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  // Públicas
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'registro',
    loadComponent: () => import('./pages/registro/registro.page').then((m) => m.RegistroPage),
  },
  // Requieren sesión
  {
    path: 'inicio',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/inicio/inicio.page').then((m) => m.InicioPage),
  },
  {
    path: 'perfil',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/perfil/perfil.page').then((m) => m.PerfilPage),
  },
  {
    path: 'cuenta',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/cuenta/cuenta.page').then((m) => m.CuentaPage),
  },
  {
    path: 'codigo',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/codigo/codigo.page').then((m) => m.CodigoPage),
  },
  {
    path: 'qr',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/qr/qr.page').then((m) => m.QrPage),
  },
  {
    path: 'confirmacion',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/confirmacion/confirmacion.page').then((m) => m.ConfirmacionPage),
  },
  {
    path: 'pago-completado',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/pago-completado/pago-completado.page').then((m) => m.PagoCompletadoPage),
  },
  { path: '**', redirectTo: 'home' },
];
