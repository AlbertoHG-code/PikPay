import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonInput, IonButton, IonLabel, IonSpinner } from '@ionic/angular';

import { ApiService, mensajeError } from '../core/api.service';
import { SesionService } from '../core/sesion.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [IonContent, IonInput, IonButton, IonLabel, IonSpinner, FormsModule],
})
export class HomePage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  correo = '';
  contrasena = '';
  readonly cargando = signal(false);

  constructor() {
    // Si ya hay sesión guardada, entrar directo.
    if (inject(SesionService).activa()) {
      this.router.navigate(['/inicio'], { replaceUrl: true });
    }
  }

  iniciarSesion() {
    if (this.correo.trim() === '' || this.contrasena.trim() === '') {
      alert('Por favor, completa todos los campos.');
      return;
    }
    this.cargando.set(true);
    this.api.login(this.correo.trim(), this.contrasena).subscribe({
      next: () => {
        this.cargando.set(false);
        this.contrasena = '';
        this.router.navigate(['/inicio'], { replaceUrl: true });
      },
      error: (e) => {
        this.cargando.set(false);
        alert(mensajeError(e));
      },
    });
  }

  irARegistro() {
    this.router.navigate(['/registro']);
  }
}
