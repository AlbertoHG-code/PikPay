import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  IonContent,
  IonIcon,
  IonButton
} from '@ionic/angular';

import { addIcons } from 'ionicons';

import {
  arrowBackOutline,
  personOutline,
  mailOutline,
  lockClosedOutline,
  eyeOutline,
  eyeOffOutline,
  saveOutline,
  informationCircleOutline
} from 'ionicons/icons';
import type { Observable } from 'rxjs';
import { concat, last } from 'rxjs';

import { ApiService, mensajeError } from '../../core/api.service';
import { SesionService } from '../../core/sesion.service';

/** Datos del usuario autenticado (PUT /api/usuarios/me) y cambio de contraseña (PUT /api/usuarios/me/password). */
@Component({
  selector: 'app-informacion-personal',
  templateUrl: './informacion-personal.page.html',
  styleUrls: ['./informacion-personal.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonButton
  ]
})
export class InformacionPersonalPage {

  private readonly api = inject(ApiService);
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  // La app no usa zone.js: tras una respuesta del servidor hay que pedir que se redibuje.
  private readonly cdr = inject(ChangeDetectorRef);

  nombre: string = '';
  apellidos: string = '';
  correo: string = '';

  contrasenaActual: string = '';
  nuevaContrasena: string = '';
  confirmarContrasena: string = '';

  mostrarContrasena: boolean = false;
  readonly guardando = signal(false);

  constructor() {
    addIcons({
      arrowBackOutline,
      personOutline,
      mailOutline,
      lockClosedOutline,
      eyeOutline,
      eyeOffOutline,
      saveOutline,
      informationCircleOutline
    });
  }

  /** Cada vez que se abre la pantalla muestra los datos actuales de la sesión. */
  ionViewWillEnter() {
    const u = this.sesion.usuario();
    if (u) {
      this.nombre = u.nombre;
      this.apellidos = u.apellidos;
      this.correo = u.email;
    }
    this.cdr.markForCheck();
  }

  regresarPerfil() {
    this.router.navigate(['/perfil']);
  }

  cambiarVisibilidad() {
    this.mostrarContrasena = !this.mostrarContrasena;
  }

  guardarCambios() {

    if (!this.nombre.trim() || !this.apellidos.trim() || !this.correo.trim()) {
      alert('Completa tu nombre, apellidos y correo electrónico.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.correo.trim())) {
      alert('Ingresa un correo electrónico válido.');
      return;
    }

    const cambioContrasena =
      this.contrasenaActual ||
      this.nuevaContrasena ||
      this.confirmarContrasena;

    if (cambioContrasena) {

      if (!this.contrasenaActual ||
          !this.nuevaContrasena ||
          !this.confirmarContrasena) {
        alert('Completa los tres campos para cambiar tu contraseña.');
        return;
      }

      if (this.nuevaContrasena.length < 8) {
        alert('La nueva contraseña debe tener al menos 8 caracteres.');
        return;
      }

      if (this.nuevaContrasena !== this.confirmarContrasena) {
        alert('Las contraseñas nuevas no coinciden.');
        return;
      }
    }

    const u = this.sesion.usuario();
    const datosCambiaron = !u
      || u.nombre !== this.nombre.trim()
      || u.apellidos !== this.apellidos.trim()
      || u.email !== this.correo.trim().toLowerCase();

    const pasos: Observable<unknown>[] = [];
    if (datosCambiaron) {
      pasos.push(this.api.actualizarPerfil(this.nombre.trim(), this.apellidos.trim(), this.correo.trim()));
    }
    if (cambioContrasena) {
      pasos.push(this.api.cambiarPassword(this.contrasenaActual, this.nuevaContrasena));
    }
    if (pasos.length === 0) {
      alert('No hay cambios que guardar.');
      return;
    }

    this.guardando.set(true);
    concat(...pasos).pipe(last()).subscribe({
      next: () => {
        this.guardando.set(false);
        this.contrasenaActual = '';
        this.nuevaContrasena = '';
        this.confirmarContrasena = '';
        this.correo = this.sesion.usuario()?.email ?? this.correo;
        this.cdr.markForCheck();
        alert(cambioContrasena ? 'Datos y contraseña actualizados.' : 'Datos actualizados.');
      },
      error: (e) => {
        this.guardando.set(false);
        this.cdr.markForCheck();
        alert(mensajeError(e));
      },
    });
  }
}
