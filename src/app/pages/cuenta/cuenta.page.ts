import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonLabel, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cardOutline, homeOutline } from 'ionicons/icons';

import { ApiService, mensajeError } from '../../core/api.service';
import { SesionService } from '../../core/sesion.service';

/** Vincula la CLABE donde el usuario recibe los pagos CoDi (necesaria para cobrar). */
@Component({
  selector: 'app-cuenta',
  templateUrl: './cuenta.page.html',
  styleUrls: ['../codigo/codigo.page.scss'],
  imports: [IonContent, IonIcon, IonInput, IonButton, IonLabel, IonSpinner, FormsModule],
})
export class CuentaPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  clabe = '';
  titular = '';
  readonly cargando = signal(false);

  constructor() {
    addIcons({ cardOutline, homeOutline });
    const u = inject(SesionService).usuario();
    if (u) this.titular = `${u.nombre} ${u.apellidos}`;
  }

  guardar() {
    const clabe = this.clabe.replace(/\D/g, '');
    if (clabe.length !== 18) {
      alert('La CLABE debe tener 18 dígitos.');
      return;
    }
    if (this.titular.trim() === '') {
      alert('Escribe el nombre del titular.');
      return;
    }
    this.cargando.set(true);
    this.api.agregarCuenta(clabe, this.titular.trim()).subscribe({
      next: (c) => {
        this.cargando.set(false);
        alert(c.codiStatus === 'ACTIVE'
          ? `Cuenta ${c.banco} •••• ${c.terminacion} lista para recibir pagos.`
          : `Cuenta registrada. Tu banco la está activando para CoDi (estado: ${c.codiStatus}).`);
        this.router.navigate(['/perfil']);
      },
      error: (e) => {
        this.cargando.set(false);
        alert(mensajeError(e));
      },
    });
  }

  regresar() {
    this.router.navigate(['/perfil']);
  }
}
