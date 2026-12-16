import { Injectable, computed, signal } from '@angular/core';

import type { Sesion, Usuario } from './modelos';

const CLAVE = 'pikpay_sesion';

/**
 * Guarda la sesión (tokens y usuario) en el almacenamiento del navegador/WebView.
 * Para producción conviene cambiar localStorage por @capacitor/preferences.
 */
@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly sesion = signal<Sesion | null>(this.leer());

  readonly usuario = computed<Usuario | null>(() => this.sesion()?.usuario ?? null);
  readonly activa = computed(() => this.sesion() !== null);

  get accessToken(): string | null {
    return this.sesion()?.accessToken ?? null;
  }

  get refreshToken(): string | null {
    return this.sesion()?.refreshToken ?? null;
  }

  guardar(s: Sesion): void {
    this.sesion.set(s);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(s));
    } catch {
      /* almacenamiento no disponible: la sesión vive solo en memoria */
    }
  }

  /** Reemplaza los datos del usuario sin tocar los tokens (tras editar el perfil). */
  actualizarUsuario(u: Usuario): void {
    const actual = this.sesion();
    if (actual) this.guardar({ ...actual, usuario: u });
  }

  cerrar(): void {
    this.sesion.set(null);
    try {
      localStorage.removeItem(CLAVE);
    } catch {
      /* nada que limpiar */
    }
  }

  private leer(): Sesion | null {
    try {
      const raw = localStorage.getItem(CLAVE);
      return raw ? (JSON.parse(raw) as Sesion) : null;
    } catch {
      return null;
    }
  }
}
