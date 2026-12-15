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
  {
    path: 'nfc',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/nfc/nfc.page').then((m) => m.NfcPage),
  },
  {
    path: 'historial',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/historial/historial.page').then((m) => m.HistorialPage),
  },
  {
    path: 'cuentas',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/cuentas/cuentas.page').then((m) => m.CuentasPage),
  },
  // Ruta anterior de "vincular cuenta": ahora todo vive en Cuentas vinculadas
  { path: 'cuenta', redirectTo: 'cuentas' },
  {
    path: 'informacion-personal',
    canActivate: [sesionGuard],
    loadComponent: () =>
      import('./pages/informacion-personal/informacion-personal.page').then((m) => m.InformacionPersonalPage),
  },
  {
    path: 'atencion-cliente',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/atencion-cliente/atencion-cliente.page').then((m) => m.AtencionClientePage),
  },
  {
    path: 'acerca',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/acerca/acerca.page').then((m) => m.AcercaPage),
  },
  { path: '**', redirectTo: 'home' },
];
