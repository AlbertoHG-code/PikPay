import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'inicio',
    loadComponent: () => import('./pages/inicio/inicio.page').then((m) => m.InicioPage),
  },
  {
    path: 'perfil',
    loadComponent: () => import('./pages/perfil/perfil.page').then((m) => m.PerfilPage),
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
  {
    path: 'codigo',
    loadComponent: () => import('./pages/codigo/codigo.page').then((m) => m.CodigoPage),
  },
  {
    path: 'confirmacion',
    loadComponent: () => import('./pages/confirmacion/confirmacion.page').then((m) => m.ConfirmacionPage),
  },
  {
    path: 'qr',
    loadComponent: () => import('./pages/qr/qr.page').then((m) => m.QrPage),
  },
  {
    path: 'pago-completado',
    loadComponent: () => import('./pages/pago-completado/pago-completado.page').then((m) => m.PagoCompletadoPage),
  },
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  {
    path: 'nfc',
    loadComponent: () => import('./pages/nfc/nfc.page').then((m) => m.NfcPage),
  },
];
