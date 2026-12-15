import { Component } from '@angular/core';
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

  nombreCompleto: string = 'Anonimo A. B.';
  correo: string = 'anonimo123@correo.com';

  contrasenaActual: string = '';
  nuevaContrasena: string = '';
  confirmarContrasena: string = '';

  mostrarContrasena: boolean = false;

  constructor(private router: Router) {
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

  regresarPerfil() {
    this.router.navigate(['/perfil']);
  }

  cambiarVisibilidad() {
    this.mostrarContrasena = !this.mostrarContrasena;
  }

  guardarCambios() {

    if (!this.nombreCompleto.trim() || !this.correo.trim()) {
      alert('Completa tu nombre y correo electrónico.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.correo)) {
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

    alert(
      'La información está validada. ' +
      'El guardado definitivo estará disponible cuando conectemos el backend.'
    );
  }
}