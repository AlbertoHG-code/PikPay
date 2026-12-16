import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonInput, IonLabel, IonSpinner } from '@ionic/angular';

import { ApiService, mensajeError } from '../../core/api.service';

@Component({
  selector: 'app-registro',
  templateUrl: './registro.page.html',
  // Mismo diseño que el inicio de sesión
  styleUrls: ['../../home/home.page.scss'],
  imports: [IonContent, IonInput, IonButton, IonLabel, IonSpinner, FormsModule],
})
export class RegistroPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  nombre = '';
  apellidos = '';
  correo = '';
  telefono = '';
  contrasena = '';
  readonly cargando = signal(false);

  registrar() {
    if ([this.nombre, this.apellidos, this.correo, this.telefono, this.contrasena].some((v) => v.trim() === '')) {
      alert('Por favor, completa todos los campos.');
      return;
    }
    if (this.contrasena.length < 8) {
      alert('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    this.cargando.set(true);
    this.api.registrar({
      nombre: this.nombre.trim(),
      apellidos: this.apellidos.trim(),
      email: this.correo.trim(),
      telefono: this.telefono.trim(),
      password: this.contrasena,
    }).subscribe({
      next: () => {
        this.cargando.set(false);
        this.router.navigate(['/inicio'], { replaceUrl: true });
      },
      error: (e) => {
        this.cargando.set(false);
        alert(mensajeError(e));
      },
    });
  }

  irALogin() {
    this.router.navigate(['/home']);
  }
}
